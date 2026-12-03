/**
 * Integration tests: the real Nest app against a real Postgres (prism_test),
 * connected as the NON-owner app role so Row-Level Security is enforced
 * exactly as in production. Requires `pnpm db:setup` first.
 */
import "reflect-metadata";
import type { INestApplication } from "@nestjs/common";
import bcrypt from "bcryptjs";
import { eq, sql } from "drizzle-orm";
import { SignJWT } from "jose";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { QUESTION_BANK } from "@prism/ai";
import { createDb, dropTenant, schema, withTenant, type Db } from "@prism/db";
import { runMigrations } from "@prism/db/migrate";
import { DEMO_PASSWORD, seedDemo } from "@prism/db/seed";
import { validateStatement } from "@prism/xapi";
import { createApp } from "../src/bootstrap";

const APP_URL = process.env.TEST_DATABASE_URL ?? "postgres://prism_app:prism_app@localhost:5432/prism_test";
const OWNER_URL = process.env.TEST_DATABASE_OWNER_URL ?? "postgres://prism_owner:prism_owner@localhost:5432/prism_test";
process.env.PRISM_AI_PROVIDER = "deterministic";
process.env.JWT_SECRET = "test-secret";

let app: INestApplication;
let owner: { pool: { end(): Promise<void> }; db: Db };
let appDb: { pool: { end(): Promise<void> }; db: Db };
let northline: string;
let rival: string;
/** drizzle wraps driver errors ("Failed query: …"); the Postgres message is on .cause. */
const causeMatches = (re: RegExp) => (e: Error & { cause?: Error }) => re.test(`${e.message} ${e.cause?.message ?? ""}`);
const http = () => request(app.getHttpServer());

async function login(tenant: string, email: string, password = DEMO_PASSWORD) {
  const r = await http().post("/auth/login").send({ tenant, email, password });
  expect(r.status, JSON.stringify(r.body)).toBe(200);
  return r.body.token as string;
}
const as = (token: string) => ({
  get: (u: string) => http().get(u).set("Authorization", `Bearer ${token}`),
  post: (u: string, b: object = {}) => http().post(u).set("Authorization", `Bearer ${token}`).send(b),
  put: (u: string, b: object = {}) => http().put(u).set("Authorization", `Bearer ${token}`).send(b),
});

beforeAll(async () => {
  await runMigrations(OWNER_URL);
  owner = createDb(OWNER_URL, 2);
  appDb = createDb(APP_URL, 2);
  ({ tenantId: northline } = await seedDemo(owner.db, { learners: 24, quiet: true }));

  // A second, unrelated tenant ("Rival Logistics") with a designer and a learner.
  await dropTenant(owner.db, "rival");
  const [t] = await owner.db.insert(schema.tenants).values({ slug: "rival", name: "Rival Logistics (test)", settings: {} }).returning();
  rival = t!.id;
  await withTenant(owner.db, rival, async (tx) => {
    const hash = await bcrypt.hash(DEMO_PASSWORD, 4);
    for (const [email, role] of [["designer@rival.example", "designer"], ["learner@rival.example", "learner"]] as const) {
      const [u] = await tx.insert(schema.users).values({ tenantId: rival, email, name: email, passwordHash: hash }).returning();
      await tx.insert(schema.userRoles).values({ tenantId: rival, userId: u!.id, role });
    }
  });
  app = await createApp({ databaseUrl: APP_URL, ownerDatabaseUrl: OWNER_URL }, false);
  await app.init();
}, 60_000);

afterAll(async () => {
  await app?.close();
  await owner?.pool.end();
  await appDb?.pool.end();
});

// ---------------------------------------------------------------------------
describe("tenant isolation", () => {
  it("API: a user in another tenant cannot list, read, decide or play Northline's records", async () => {
    const r = as(await login("rival", "designer@rival.example"));
    const [c] = await withTenant(owner.db, northline, (tx) => tx.select().from(schema.outcomeContracts).limit(1));
    const [pending] = await withTenant(owner.db, northline, (tx) => tx.select().from(schema.approvals).where(eq(schema.approvals.status, "pending")));

    expect((await r.get("/contracts")).body).toEqual([]);
    expect((await r.get(`/contracts/${c!.id}`)).status).toBe(404);
    expect((await r.post(`/approvals/${pending!.id}/decide`, { decision: "approved" })).status).toBe(404);
    expect((await r.get("/publications")).body).toEqual([]);
    const learner = as(await login("rival", "learner@rival.example"));
    expect((await learner.get("/player/northline-safe-driving-demo")).status).toBe(404);
  });

  it("login is scoped to the tenant: the right password in the wrong tenant fails", async () => {
    const r = await http().post("/auth/login").send({ tenant: "rival", email: "maya@northline.example", password: DEMO_PASSWORD });
    expect(r.status).toBe(401);
  });

  it("database: RLS hides other tenants' rows from the app role, even with explicit filters", async () => {
    const seen = await withTenant(appDb.db, rival, (tx) => tx.select({ n: sql<number>`count(*)::int` }).from(schema.outcomeContracts).where(eq(schema.outcomeContracts.tenantId, northline)));
    expect(seen[0]!.n).toBe(0);
    const xapi = await withTenant(appDb.db, rival, (tx) => tx.select({ n: sql<number>`count(*)::int` }).from(schema.xapiStatements));
    expect(xapi[0]!.n).toBe(0);
    // With no tenant context at all, nothing is visible.
    const none = await appDb.db.select({ n: sql<number>`count(*)::int` }).from(schema.users);
    expect(none[0]!.n).toBe(0);
    // The owner (migrations) role sees both tenants — proving the rows exist.
    const all = await owner.db.select({ n: sql<number>`count(distinct tenant_id)::int` }).from(schema.users);
    expect(all[0]!.n).toBeGreaterThanOrEqual(2);
  });

  it("database: the app role cannot write a row into another tenant", async () => {
    await expect(withTenant(appDb.db, rival, (tx) =>
      tx.insert(schema.auditLog).values({ tenantId: northline, action: "x", subjectType: "x", details: {} }),
    )).rejects.toSatisfy(causeMatches(/row-level security/));
  });

  it("a token for one tenant cannot be replayed with a forged tenant id", async () => {
    const forged = await new SignJWT({ tid: northline, tslug: "northline", roles: ["tenant_admin"] }).setProtectedHeader({ alg: "HS256" }).setSubject("00000000-0000-0000-0000-000000000000").setExpirationTime("1h").sign(new TextEncoder().encode("wrong-secret"));
    expect((await as(forged).get("/contracts")).status).toBe(401);
  });
});

// ---------------------------------------------------------------------------
describe("audit and immutability", () => {
  it("audit_log, ai_runs and genome commits cannot be changed by the app role", async () => {
    await expect(withTenant(appDb.db, northline, (tx) => tx.execute(sql`update audit_log set action = 'tampered'`))).rejects.toThrow();
    await expect(withTenant(appDb.db, northline, (tx) => tx.execute(sql`delete from ai_runs`))).rejects.toThrow();
    await expect(withTenant(appDb.db, northline, (tx) => tx.execute(sql`update genome_commits set message = 'rewritten'`))).rejects.toThrow();
  });

  it("a learning object cannot exist without a link to a genome node", async () => {
    const [p] = await withTenant(owner.db, northline, (tx) => tx.select().from(schema.pathways).limit(1));
    await expect(withTenant(appDb.db, northline, (tx) =>
      tx.insert(schema.learningObjects).values({ tenantId: northline, pathwayId: p!.id, kind: "micro_lesson", title: "Orphan", position: 99 }),
    )).rejects.toSatisfy(causeMatches(/must trace to at least one genome node/));
  });
});

// ---------------------------------------------------------------------------
describe("RBAC", () => {
  it("roles see only what they are permitted to", async () => {
    const learner = as(await login("northline", "learner@northline.example"));
    expect((await learner.get("/contracts")).status).toBe(403);
    expect((await learner.get("/player")).status).toBe(200);
    const sme = as(await login("northline", "sam@northline.example"));
    expect((await sme.post("/contracts", {})).status).toBe(403);
    const manager = as(await login("northline", "lee@northline.example"));
    expect((await manager.get("/audit")).status).toBe(403);
    expect((await http().get("/contracts")).status).toBe(401);
  });
});

// ---------------------------------------------------------------------------
const NEW_CONTRACT = {
  title: "Test contract", kpi_name: "Incidents", kpi_unit: "count", kpi_direction: "decrease", baseline: 10, target: 5, deadline: "2027-12-31",
  audience: "Delivery drivers", behaviors: [{ description: "Perform a walkaround check before reversing" }],
};

/** Answers every question with the option that maximises (or minimises) a given cell. */
async function runDiagnosis(r: ReturnType<typeof as>, contractId: string, pick: (scores: Record<string, number | undefined>) => number) {
  let q = (await r.post(`/contracts/${contractId}/diagnosis/start`)).body.question;
  for (let i = 0; i < 12; i++) {
    const bank = QUESTION_BANK.find((x) => x.id === q.id)!;
    const best = bank.options.map((o, k) => ({ k, v: pick(o.scores) })).sort((a, b) => b.v - a.v)[0]!.k;
    const res = await r.post(`/contracts/${contractId}/diagnosis/answer`, { option_index: best });
    expect(res.status, JSON.stringify(res.body)).toBe(201);
    if (res.body.done) return res.body.outcome;
    q = res.body.next;
  }
  throw new Error("diagnosis did not finish");
}

describe("Honesty Engine routing (through the API)", () => {
  it("routes an environment problem away from training and blocks proposing a course", async () => {
    const maya = as(await login("northline", "maya@northline.example"));
    const c = (await maya.post("/contracts", { ...NEW_CONTRACT, title: "Scanner uploads" })).body;
    const outcome = await runDiagnosis(maya, c.id, (s) => (s.resources ?? 0) - (s.knowledge ?? 0));
    expect(outcome.training_is_fix).toBe(false);
    expect(outcome.primary_cause).toBe("resources");
    expect(outcome.non_training_actions.length).toBeGreaterThan(0);
    const p = await maya.post(`/contracts/${c.id}/propose`);
    expect(p.status).toBe(409);
    expect(p.body.message).toMatch(/does not recommend training/);
    expect((await maya.post(`/contracts/${c.id}/close-not-training`)).body.status).toBe("not_training");
  });
});

// ---------------------------------------------------------------------------
describe("full Phase 1 loop: contract → genome → pathway → publish → learner → analytics", () => {
  it("runs end to end with separation of duties at each gate", async () => {
    const maya = as(await login("northline", "maya@northline.example"));
    const alex = as(await login("northline", "alex@northline.example"));
    const sam = as(await login("northline", "sam@northline.example"));
    const jordan = as(await login("northline", "jordan@northline.example"));
    const admin = as(await login("northline", "admin@northline.example"));

    // Analysis: a knowledge gap → training is the fix
    const c = (await maya.post("/contracts", NEW_CONTRACT)).body;
    const outcome = await runDiagnosis(maya, c.id, (s) => (s.knowledge ?? 0) * 2 - Object.values(s).reduce((a, b) => a! + (b ?? 0), 0)!);
    expect(outcome.training_is_fix).toBe(true);

    // Contract gate: an admin who proposes may not sign their own proposal
    const ownProposal = (await admin.post(`/contracts/${c.id}/propose`)).body;
    const self = await admin.post(`/approvals/${ownProposal.id}/decide`, { decision: "approved" });
    expect(self.status).toBe(403);
    expect(self.body.message).toMatch(/separation of duties/);
    expect((await maya.post(`/approvals/${ownProposal.id}/decide`, { decision: "approved" })).status).toBe(403); // designers cannot sign contracts
    expect((await jordan.post(`/approvals/${ownProposal.id}/decide`, { decision: "approved" })).body.effect).toEqual({ contract: "signed" });

    // Design: genome drafted, branched, edited, merged by a second designer
    const g = (await maya.post(`/contracts/${c.id}/genome`)).body;
    expect(g.provider).toBe("deterministic");
    const gid = g.genome.id;
    const mainHead = (await maya.get(`/genomes/${gid}/branches/main`)).body;
    const direct = await maya.post(`/genomes/${gid}/branches/main/commits`, { content: mainHead.content, message: "Direct edit to main", expected_head: mainHead.commit.id });
    expect(direct.status, JSON.stringify(direct.body)).toBe(409); // main is protected
    expect(direct.body.message).toMatch(/protected/);
    await maya.post(`/genomes/${gid}/branches`, { name: "edit", from: "main" });
    const head = (await maya.get(`/genomes/${gid}/branches/edit`)).body;
    const edited = { ...head.content, nodes: head.content.nodes.map((n: { critical: boolean }, i: number) => (i === 0 ? { ...n, critical: !n.critical } : n)) };
    const commit = await maya.post(`/genomes/${gid}/branches/edit/commits`, { content: edited, message: "Toggle criticality", expected_head: head.commit.id });
    expect(commit.status, JSON.stringify(commit.body)).toBe(201);
    const stale = await maya.post(`/genomes/${gid}/branches/edit/commits`, { content: edited, message: "stale", expected_head: head.commit.id });
    expect(stale.status).toBe(409); // optimistic concurrency
    const diff = (await maya.get(`/genomes/${gid}/diff?from=main&to=edit`)).body;
    expect(diff.nodesModified).toHaveLength(1);
    const mr = (await maya.post(`/genomes/${gid}/merge-requests`, { source: "edit" })).body;
    expect((await maya.post(`/approvals/${mr.id}/decide`, { decision: "approved" })).status).toBe(403);
    const merged = (await alex.post(`/approvals/${mr.id}/decide`, { decision: "approved" })).body;
    expect(merged.effect.kind).toBe("fast_forward");
    expect((await maya.get(`/genomes/${gid}/branches/main`)).body.commit.id).toBe(commit.body.commit.id);

    // Development: generate, score, review
    const p = (await maya.post(`/genomes/${gid}/pathways`, { title: "Test pathway" })).body;
    let pathway;
    for (let i = 0; i < 100; i++) {
      pathway = (await maya.get(`/pathways/${p.id}`)).body;
      if (!pathway.pathway.status.startsWith("generating")) break;
      await new Promise((r) => setTimeout(r, 100));
    }
    expect(pathway.pathway.status).toBe("draft");
    expect(pathway.items.length).toBeGreaterThanOrEqual(2);
    for (const item of pathway.items) {
      expect(item.nodeIds.length).toBeGreaterThan(0); // every asset traces to the genome
      expect(item.report).not.toBeNull();
    }
    expect((await maya.post(`/pathways/${p.id}/publications`, { kind: "hosted" })).status).toBe(409); // nothing approved yet
    for (const item of pathway.items) {
      const rr = await maya.post(`/learning-objects/${item.id}/request-review`, item.report.passed ? {} : { override_reason: "Placeholders to be completed by the SME during review." });
      expect(rr.status, JSON.stringify(rr.body)).toBe(201);
      expect((await sam.post(`/approvals/${rr.body.id}/decide`, { decision: "approved" })).status).toBe(201);
    }

    // Implementation: publish hosted + SCORM
    const pub = (await maya.post(`/pathways/${p.id}/publications`, { kind: "hosted" })).body;
    const scormPub = (await maya.post(`/pathways/${p.id}/publications`, { kind: "scorm12" })).body;
    const zip = await maya.get(`/publications/${scormPub.id}/scorm.zip`).buffer(true).parse((res, cb) => { const d: Buffer[] = []; res.on("data", (x: Buffer) => d.push(x)); res.on("end", () => cb(null, Buffer.concat(d))); });
    expect(zip.status).toBe(200);
    expect((zip.body as Buffer).subarray(0, 2).toString()).toBe("PK");

    // Learner: open, answer everything correctly, complete
    const learner = as(await login("northline", "learner@northline.example"));
    const open = (await learner.get(`/player/${pub.token}`)).body;
    const events: object[] = [];
    open.assets.forEach((a: { content: { kind: string; items?: { id: string; options: { correct: boolean }[] }[]; blocks?: { type: string; item?: { id: string; options: { correct: boolean }[] } }[] } }, i: number) => {
      events.push({ type: "experienced", asset_index: i });
      const items = a.content.kind === "assessment" ? a.content.items! : a.content.blocks!.filter((b) => b.type === "question").map((b) => b.item!);
      for (const it of items) events.push({ type: "answered", asset_index: i, item_id: it.id, option_index: it.options.findIndex((o) => o.correct) });
    });
    events.push({ type: "completed" });
    const done = await learner.post(`/player/${pub.token}/events`, { events });
    expect(done.status, JSON.stringify(done.body)).toBe(201);
    expect(done.body.result).toMatchObject({ scaled: 1, passed: true });

    // Every stored statement is valid xAPI and carries no email address
    const stmts = await withTenant(owner.db, northline, (tx) => tx.select().from(schema.xapiStatements).where(eq(schema.xapiStatements.enrollmentId, open.enrollment.id)));
    expect(stmts.length).toBe(events.length + 1); // completed → completed + passed
    for (const s of stmts) {
      const v = validateStatement(s.statement);
      expect(v.ok, JSON.stringify(v)).toBe(true);
      expect(JSON.stringify(s.statement)).not.toMatch(/@northline\.example|mbox/);
    }

    // Evaluation: analytics reflect the learner
    const an = (await as(await login("northline", "lee@northline.example")).get(`/analytics/pathways/${p.id}`)).body;
    expect(an.funnel).toMatchObject({ enrolled: 1, completed: 1, passed: 1 });
    expect(an.items.every((i: { difficulty: number }) => i.difficulty === 1)).toBe(true);
  }, 60_000);

  it("seeded analytics match an independent count from the database", async () => {
    const [p] = await withTenant(owner.db, northline, (tx) => tx.select().from(schema.pathways).where(eq(schema.pathways.title, "Safe driving essentials")));
    const an = (await as(await login("northline", "lee@northline.example")).get(`/analytics/pathways/${p!.id}`)).body;
    const [row] = await withTenant(owner.db, northline, (tx) => tx.execute<{ completed: number; passed: number }>(sql`
      with e as (select e.* from enrollments e join publications p on p.id = e.publication_id where p.pathway_id = ${p!.id})
      select (select count(*)::int from e where status = 'completed') as completed,
             (select count(distinct x.enrollment_id)::int from xapi_statements x join e on e.id = x.enrollment_id where x.verb = 'passed') as passed`).then((r) => r.rows));
    expect(an.funnel.completed).toBe(row!.completed);
    expect(an.funnel.passed).toBe(row!.passed);
    expect(an.uncovered.map((u: { stable_id: string }) => u.stable_id)).toContain("time-pressure");
  });
});
