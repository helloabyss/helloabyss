/**
 * Seeds the FICTIONAL demo tenant "Northline Freight": a full
 * contract → diagnosis → genome (with branches, merges, an open merge
 * request) → pathway (with a real auto-revision) → publication → 120
 * learners' xAPI records story. Safe to re-run: it replaces the demo tenant.
 *
 *   pnpm db:seed            (uses DATABASE_OWNER_URL)
 */
import bcrypt from "bcryptjs";
import { eq, sql } from "drizzle-orm";
import { applyScores, decide, emptyBemState, QUESTION_BANK, structuralAutofix, type BemState } from "@prism/ai";
import type { GenomeContent } from "@prism/genome-schema";
import { canonicalize, mergeGenomes, snapshotHash } from "@prism/genome-vcs";
import { DEFAULT_HOUSE_STYLE, scoreAsset, type LearningAsset, type NodeInfo } from "@prism/pedagogy-engine";
import { buildStatement } from "@prism/xapi";
import { createDb, schema, withTenant, type Db, type Tx } from "../src/index";
import { ASSESSMENT, CAMERA_BRANCH_EDGES, CAMERA_BRANCH_NODES, FAULT_LESSON_V1, GENOME_V1, ITEM_RATES, LESSONS, RAIN_BRANCH_NODES } from "./demo-content";

export const DEMO_SLUG = "northline";
export const DEMO_PASSWORD = "prism-demo-2026";
const API_BASE = process.env.API_PUBLIC_URL ?? "http://localhost:4000";

/** Deterministic PRNG (mulberry32) so the demo data is identical on every run. */
function rng(seed: number) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const days = (n: number) => new Date(Date.now() - n * 86_400_000);

export async function seedDemo(db: Db, opts: { learners?: number; quiet?: boolean } = {}) {
  const log = (m: string) => !opts.quiet && console.log(m);
  const nLearners = opts.learners ?? 120;

  // ---------------------------------------------------------------- reset
  await db.transaction(async (tx) => {
    await tx.execute(sql`alter table audit_log disable trigger audit_log_append_only`);
    await tx.execute(sql`alter table ai_runs disable trigger ai_runs_append_only`);
    await tx.delete(schema.tenants).where(eq(schema.tenants.slug, DEMO_SLUG));
    await tx.execute(sql`alter table audit_log enable trigger audit_log_append_only`);
    await tx.execute(sql`alter table ai_runs enable trigger ai_runs_append_only`);
  });

  const [tenant] = await db.insert(schema.tenants).values({
    slug: DEMO_SLUG, name: "Northline Freight (fictional demo)", demo: true, dataRegion: "us",
    settings: { house_style: DEFAULT_HOUSE_STYLE, branding: { product_name: "PRISM", accent: "#3b4cca" }, xapi_base: `${API_BASE}/xapi/t/${DEMO_SLUG}` },
  }).returning();
  const T = tenant!.id;

  await withTenant(db, T, async (tx) => {
    const audit = (actorId: string | null, action: string, subjectType: string, subjectId: string | null, details: object, at: Date) =>
      tx.insert(schema.auditLog).values({ tenantId: T, actorId, action, subjectType, subjectId, details, createdAt: at });

    await tx.insert(schema.benchmarkConsents).values({ tenantId: T, optedIn: false });

    // -------------------------------------------------------------- people
    const hash = await bcrypt.hash(DEMO_PASSWORD, 10);
    const mkUser = async (email: string, name: string, roles: (typeof schema.roleEnum.enumValues)[number][]) => {
      const [u] = await tx.insert(schema.users).values({ tenantId: T, email, name, passwordHash: hash }).returning();
      await tx.insert(schema.userRoles).values(roles.map((role) => ({ tenantId: T, userId: u!.id, role })));
      return u!;
    };
    const admin = await mkUser("admin@northline.example", "Riley Admin", ["tenant_admin"]);
    const maya = await mkUser("maya@northline.example", "Maya (Instructional Designer)", ["designer"]);
    const alex = await mkUser("alex@northline.example", "Alex (Instructional Designer)", ["designer"]);
    const sam = await mkUser("sam@northline.example", "Sam (Fleet Safety SME)", ["sme"]);
    const lee = await mkUser("lee@northline.example", "Lee (Depot Manager)", ["manager"]);
    const jordan = await mkUser("jordan@northline.example", "Jordan (VP Operations)", ["executive"]);
    await mkUser("learner@northline.example", "Demo Learner", ["learner"]);
    log("users created");

    // -------------------------------------------------------------- contracts
    const contract = async (v: Omit<typeof schema.outcomeContracts.$inferInsert, "tenantId" | "createdBy">, behaviors: string[], at: Date) => {
      const [c] = await tx.insert(schema.outcomeContracts).values({ ...v, tenantId: T, createdBy: maya.id, createdAt: at, updatedAt: at }).returning();
      await tx.insert(schema.targetBehaviors).values(behaviors.map((description, position) => ({ tenantId: T, contractId: c!.id, description, position })));
      await tx.insert(schema.kpiSeries).values({ tenantId: T, contractId: c!.id, observedAt: at.toISOString().slice(0, 10), value: v.baseline, source: "baseline (entered at contract creation)" });
      await audit(maya.id, "contract.create", "contract", c!.id, { title: v.title }, at);
      return c!;
    };

    const safety = await contract({
      title: "Cut preventable delivery-van incidents",
      kpiName: "Preventable incidents per million miles", kpiUnit: "incidents / 1M miles", kpiDirection: "decrease",
      baseline: 4.1, target: 2.5, deadline: "2027-06-30",
      audience: "Last-mile delivery drivers (vans)", audienceSize: 480,
      businessContext: "Low-speed reversing and turning incidents dominate the claims log. Insurance renewal is in Q3. (Fictional demo data.)",
      constraints: ["Max 15 minutes of training per driver per week", "Must work on a phone in the cab, on a break"],
      status: "diagnosing",
    }, ["Perform a Get Out And Look check before every reverse", "Keep the Northline following gap (4 s; 6 s in rain or dark)", "Scan mirrors and blind zones before turning"], days(41));

    const pod = await contract({
      title: "Reduce late proof-of-delivery uploads",
      kpiName: "Deliveries with proof of delivery uploaded within 15 minutes", kpiUnit: "%", kpiDirection: "increase",
      baseline: 71, target: 95, deadline: "2027-03-31",
      audience: "Last-mile delivery drivers (vans)", audienceSize: 480,
      businessContext: "Customer disputes rise when photos arrive late. (Fictional demo data.)",
      constraints: [], status: "diagnosing",
    }, ["Upload the proof-of-delivery photo at the doorstep"], days(30));

    await contract({
      title: "Improve first-time delivery success",
      kpiName: "Parcels delivered on the first attempt", kpiUnit: "%", kpiDirection: "increase",
      baseline: 88, target: 94, deadline: "2027-09-30",
      audience: "Last-mile delivery drivers (vans)", audienceSize: 480,
      businessContext: "Not yet diagnosed — start the interview to see the Honesty Engine work. (Fictional demo data.)",
      constraints: [], status: "draft",
    }, ["Use safe-place and neighbour options before returning a parcel"], days(2));

    // -------------------------------------------------------------- diagnoses
    const runDiagnosis = async (contractId: string, script: [string, number, string][], at: Date) => {
      let state: BemState = emptyBemState();
      const [s] = await tx.insert(schema.diagnosisSessions).values({ tenantId: T, contractId, provider: "deterministic", bemState: state, createdBy: maya.id, createdAt: at }).returning();
      let seq = 0;
      for (const [qid, opt, note] of script) {
        const q = QUESTION_BANK.find((x) => x.id === qid)!;
        const o = q.options[opt]!;
        state = applyScores(state, o.scores, `Answered "${o.label}" to: ${q.text}`);
        const [run] = await tx.insert(schema.aiRuns).values({ tenantId: T, task: "diagnosis.turn", taskClass: "reasoning", promptId: "diagnosis.turn", promptVersion: 1, provider: "deterministic", model: "deterministic-v1", inputHash: "seed", input: { qid, opt }, output: { scores: o.scores }, latencyMs: 1, status: "ok", createdBy: maya.id, createdAt: at }).returning();
        await tx.insert(schema.diagnosisTurns).values({ tenantId: T, sessionId: s!.id, seq: ++seq, question: { id: q.id, cell: q.cell, text: q.text, why: q.why, options: q.options.map((x) => x.label) }, answer: note ? `${o.label} — ${note}` : o.label, optionIndex: opt, stateAfter: state, aiRunId: run!.id, createdAt: at });
      }
      const outcome = decide(state);
      await tx.update(schema.diagnosisSessions).set({ bemState: state, status: "complete", outcome, completedAt: at }).where(eq(schema.diagnosisSessions.id, s!.id));
      await tx.update(schema.outcomeContracts).set({ diagnosisSummary: outcome, recommendedIntervention: outcome.recommendation }).where(eq(schema.outcomeContracts.id, contractId));
      await audit(maya.id, "diagnosis.complete", "contract", contractId, { training_is_fix: outcome.training_is_fix, primary_cause: outcome.primary_cause }, at);
      return outcome;
    };

    const safetyOutcome = await runDiagnosis(safety.id, [
      ["knowledge.gun_to_head", 2, "Ride-alongs show most drivers never learned a structured reversing check."],
      ["information.standards", 1, "There is a policy PDF, but nobody gets feedback until after an incident."],
      ["resources.tools", 1, "Rear cameras on the older vans fail often, and dense routes push drivers to rush."],
      ["incentives.consequences", 1, ""],
      ["knowledge.practice", 1, "The turning-scan standard changed this year."],
      ["capacity.fit", 0, ""],
      ["motives.value", 0, ""],
    ], days(38));
    const podOutcome = await runDiagnosis(pod.id, [
      ["knowledge.gun_to_head", 0, "Every driver can upload a photo — they do it daily."],
      ["information.standards", 0, ""],
      ["resources.tools", 2, "Handheld scanners lose signal in apartment blocks; uploads queue for hours."],
      ["incentives.consequences", 1, ""],
      ["capacity.fit", 0, ""],
      ["motives.value", 0, ""],
    ], days(28));
    if (!safetyOutcome.training_is_fix || !safetyOutcome.mixed) throw new Error("demo safety diagnosis should be mixed/training");
    if (podOutcome.training_is_fix) throw new Error("demo POD diagnosis should be non-training");
    await tx.update(schema.outcomeContracts).set({ status: "not_training" }).where(eq(schema.outcomeContracts.id, pod.id));
    await audit(maya.id, "contract.close_not_training", "contract", pod.id, { recommendation: podOutcome.recommendation }, days(28));

    // contract sign-off
    await tx.update(schema.outcomeContracts).set({ status: "signed", signedBy: jordan.id, signedAt: days(36) }).where(eq(schema.outcomeContracts.id, safety.id));
    const [ca] = await tx.insert(schema.approvals).values({ tenantId: T, subjectType: "contract", subjectId: safety.id, requestedBy: maya.id, status: "approved", decidedBy: jordan.id, decidedAt: days(36), comment: "Approved. Pair with the camera repair programme.", payload: { title: safety.title }, createdAt: days(37) }).returning();
    await audit(jordan.id, "approval.approved", "contract", safety.id, { approval: ca!.id }, days(36));
    log("contracts + diagnoses created");

    // -------------------------------------------------------------- genome + version history
    const [g] = await tx.insert(schema.genomes).values({ tenantId: T, contractId: safety.id, title: "Last-mile delivery driver (vans) — incident reduction", createdAt: days(35) }).returning();
    const G = g!.id;
    const commit = async (content: GenomeContent, parents: string[], authorId: string, message: string, at: Date) => {
      const c = canonicalize(content);
      const hash = snapshotHash(c);
      await tx.insert(schema.genomeSnapshots).values({ tenantId: T, hash, content: c, createdAt: at }).onConflictDoNothing();
      const [row] = await tx.insert(schema.genomeCommits).values({ tenantId: T, genomeId: G, snapshotHash: hash, parentIds: parents, authorId, message, createdAt: at }).returning();
      await tx.insert(schema.genomeNodeRegistry).values(c.nodes.map((n) => ({ tenantId: T, genomeId: G, stableId: n.stable_id, firstCommitId: row!.id }))).onConflictDoNothing();
      await audit(authorId, "genome.commit", "genome", G, { commit: row!.id, message }, at);
      return { id: row!.id, content: c };
    };
    const branch = (name: string, head: string, by: string, at: Date, isProtected = false) =>
      tx.insert(schema.genomeBranches).values({ tenantId: T, genomeId: G, name, headCommitId: head, isProtected, createdBy: by, createdAt: at }).returning().then((r) => r[0]!);
    const move = (id: string, head: string) => tx.update(schema.genomeBranches).set({ headCommitId: head }).where(eq(schema.genomeBranches.id, id));

    const c1 = await commit(GENOME_V1, [], maya.id, "Initial draft from the Outcome Contract (authored for the demo)", days(35));
    const main = await branch("main", c1.id, maya.id, days(35), true);

    // SME feedback: turning scan is harder than drafted
    const tuning = await branch("sme-difficulty-review", c1.id, alex.id, days(33));
    const c2 = await commit({ ...c1.content, nodes: c1.content.nodes.map((n) => (n.stable_id === "turn-scan" ? { ...n, difficulty: 0.65, description: n.description + " SME note: drivers find the shoulder check hardest at speed." } : n)) }, [c1.id], alex.id, "Raise turn-scan difficulty after SME review", days(33));
    await move(tuning.id, c2.id);

    // Diagnosis flagged faulty cameras → add fault reporting
    const cam = await branch("camera-faults", c1.id, maya.id, days(32));
    const c3 = await commit({ ...c1.content, nodes: [...c1.content.nodes, ...CAMERA_BRANCH_NODES], edges: [...c1.content.edges, ...CAMERA_BRANCH_EDGES] }, [c1.id], maya.id, "Add camera-fault reporting (diagnosis: faulty rear cameras)", days(32));
    await move(cam.id, c3.id);

    // Merge 1: fast-forward main to the SME review branch (approved by Maya)
    const [m1] = await tx.insert(schema.approvals).values({ tenantId: T, subjectType: "genome_merge", subjectId: G, requestedBy: alex.id, status: "approved", decidedBy: maya.id, decidedAt: days(31), payload: { source: "sme-difficulty-review", target: "main", kind: "fast_forward" }, createdAt: days(32) }).returning();
    await move(main.id, c2.id);
    await audit(maya.id, "approval.approved", "genome_merge", G, { approval: m1!.id, effect: { kind: "fast_forward", head: c2.id } }, days(31));

    // Merge 2: three-way merge of camera-faults into main (approved by Alex)
    const merged = mergeGenomes(c1.content, c2.content, c3.content);
    if (!merged.ok) throw new Error("demo merge should be clean");
    const c4 = await commit(merged.merged, [c2.id, c3.id], maya.id, "Merge camera-faults into main", days(30));
    const [m2] = await tx.insert(schema.approvals).values({ tenantId: T, subjectType: "genome_merge", subjectId: G, requestedBy: maya.id, status: "approved", decidedBy: alex.id, decidedAt: days(30), payload: { source: "camera-faults", target: "main", kind: "three_way" }, createdAt: days(31) }).returning();
    await move(main.id, c4.id);
    await audit(alex.id, "approval.approved", "genome_merge", G, { approval: m2!.id, effect: { kind: "three_way", head: c4.id } }, days(30));

    // Open branch with a pending merge request (shows up in the approvals queue)
    const rain = await branch("rain-and-dark", c4.id, alex.id, days(3));
    const c5 = await commit({ ...c4.content, nodes: [...c4.content.nodes, ...RAIN_BRANCH_NODES], edges: [...c4.content.edges, { from: "gap-conditions", to: "night-delivery", kind: "prerequisite" }] }, [c4.id], alex.id, "Add dark-hours delivery judgement", days(3));
    await move(rain.id, c5.id);
    await tx.insert(schema.approvals).values({ tenantId: T, subjectType: "genome_merge", subjectId: G, requestedBy: alex.id, payload: { source: "rain-and-dark", target: "main", kind: "fast_forward", source_head: c5.id, target_head: c4.id, note: "Night deliveries start in January." }, createdAt: days(2) });
    log("genome history created");

    // -------------------------------------------------------------- pathway
    const nodes: Record<string, NodeInfo> = Object.fromEntries(c4.content.nodes.map((n) => [n.stable_id, { kind: n.kind, bloom_level: n.bloom_level, decay_half_life_days: n.decay_half_life_days, title: n.title }]));
    const [p] = await tx.insert(schema.pathways).values({ tenantId: T, contractId: safety.id, genomeId: G, builtFromCommitId: c4.id, title: "Safe driving essentials", status: "published", createdBy: maya.id, createdAt: days(29) }).returning();
    const P = p!.id;
    const assetIds: { loId: string; version: number; content: LearningAsset }[] = [];

    const addAsset = async (position: number, versions: { content: LearningAsset; source: string; applied?: string[] }[]) => {
      const last = versions[versions.length - 1]!.content;
      const [lo] = await tx.insert(schema.learningObjects).values({ tenantId: T, pathwayId: P, kind: last.kind, title: last.title, position, currentVersion: versions.length, status: "published", createdAt: days(29) }).returning();
      await tx.insert(schema.loNodeLinks).values([...new Set(last.node_ids)].map((s) => ({ tenantId: T, loId: lo!.id, genomeId: G, stableId: s })));
      let i = 0;
      for (const v of versions) {
        const [row] = await tx.insert(schema.loVersions).values({ tenantId: T, loId: lo!.id, version: ++i, content: v.content, source: v.source, createdBy: maya.id, createdAt: days(29) }).returning();
        const r = scoreAsset(v.content, { nodes });
        await tx.insert(schema.pedagogyReports).values({ tenantId: T, loVersionId: row!.id, engineVersion: r.engine_version, overallScore: r.overall_score, passed: r.passed, results: r.results, revisionRound: i - 1, appliedFixes: v.applied ?? [] });
        if (i === versions.length && !r.passed) throw new Error(`demo asset "${v.content.title}" should pass`);
      }
      const [ap] = await tx.insert(schema.approvals).values({ tenantId: T, subjectType: "asset", subjectId: lo!.id, requestedBy: maya.id, status: "approved", decidedBy: sam.id, decidedAt: days(27), comment: "Accurate to Northline policy.", payload: { title: last.title, version: versions.length }, createdAt: days(28) }).returning();
      await audit(sam.id, "approval.approved", "asset", lo!.id, { approval: ap!.id }, days(27));
      assetIds.push({ loId: lo!.id, version: versions.length, content: last });
    };

    let pos = 0;
    for (const l of LESSONS) await addAsset(pos++, [{ content: l, source: "generated" }]);
    const before = scoreAsset(FAULT_LESSON_V1, { nodes });
    const fixed = structuralAutofix(FAULT_LESSON_V1, before, [30]);
    await addAsset(pos++, [{ content: FAULT_LESSON_V1, source: "generated" }, { content: fixed.asset, source: "auto_revised", applied: fixed.applied }]);
    await addAsset(pos++, [{ content: ASSESSMENT, source: "generated" }]);
    await audit(maya.id, "pathway.generated", "pathway", P, { assets: pos }, days(29));

    // -------------------------------------------------------------- publications
    const snapshot = { title: "Safe driving essentials", contract_id: safety.id, pass_mark: 0.8, assets: assetIds.map((a) => ({ lo_id: a.loId, version: a.version, content: a.content })) };
    const [hosted] = await tx.insert(schema.publications).values({ tenantId: T, pathwayId: P, kind: "hosted", token: "northline-safe-driving-demo", snapshot, createdBy: maya.id, createdAt: days(26) }).returning();
    await tx.insert(schema.publications).values({ tenantId: T, pathwayId: P, kind: "scorm12", token: "northline-safe-driving-scorm", snapshot, createdBy: maya.id, createdAt: days(26) });
    await audit(maya.id, "publication.create", "pathway", P, { publication: hosted!.id, kind: "hosted" }, days(26));
    log("pathway + publications created");

    // -------------------------------------------------------------- learners & xAPI (fictional)
    await seedLearners(tx, T, hosted!.id, snapshot, nLearners, `${API_BASE}/xapi/t/${DEMO_SLUG}`, hash);
    log(`${nLearners} learners + xAPI statements created`);
    void admin; void lee;
  });
  return { tenantId: T };
}

async function seedLearners(tx: Tx, T: string, pubId: string, snap: { title: string; contract_id: string; pass_mark: number; assets: { lo_id: string; content: LearningAsset }[] }, n: number, base: string, hash: string) {
  const r = rng(20261203);
  const coursePath = `publication/${pubId}`;
  const items = snap.assets.flatMap((a, ai) => (a.content.kind === "assessment" ? a.content.items : a.content.blocks.flatMap((b) => (b.type === "question" ? [b.item] : []))).map((item) => ({ item, a, ai })));
  const rows: (typeof schema.xapiStatements.$inferInsert)[] = [];

  for (let i = 1; i <= n; i++) {
    const id = String(i).padStart(3, "0");
    const [u] = await tx.insert(schema.users).values({ tenantId: T, email: `driver${id}@northline.example`, name: `Driver ${id}`, passwordHash: hash }).returning();
    await tx.insert(schema.userRoles).values({ tenantId: T, userId: u!.id, role: "learner" });
    const ability = (r() - 0.5) * 0.3; // learner-level variation → realistic discrimination indices
    const startedAgo = 25 - Math.floor(r() * 20);
    const started = i <= Math.round(n * 0.87);
    const completed = i <= Math.round(n * 0.77);
    const [enr] = await tx.insert(schema.enrollments).values({
      tenantId: T, publicationId: pubId, userId: u!.id, status: completed ? "completed" : started ? "in_progress" : "enrolled",
      enrolledAt: days(26), startedAt: started ? days(startedAgo) : null, completedAt: completed ? days(startedAgo - 1) : null,
    }).returning();
    if (!started) continue;
    const reached = completed ? snap.assets.length : 1 + Math.floor(r() * (snap.assets.length - 1));
    let t = days(startedAgo).getTime();
    const tick = () => new Date((t += 40_000 + Math.floor(r() * 90_000)));
    let correct = 0;
    for (let ai = 0; ai < reached; ai++) {
      const a = snap.assets[ai]!;
      const s = buildStatement({ base, userId: u!.id, verb: "experienced", activity: { path: `${coursePath}/asset/${a.lo_id}`, type: a.content.kind === "assessment" ? "assessment" : "lesson", name: a.content.title }, parentPath: coursePath, registration: enr!.id, contractId: snap.contract_id, genomeNodeId: a.content.node_ids[0], timestamp: tick() });
      rows.push({ id: s.id, tenantId: T, enrollmentId: enr!.id, userId: u!.id, verb: "experienced", objectId: s.object.id, genomeStableId: a.content.node_ids[0], statement: s, timestamp: new Date(s.timestamp) });
      for (const { item } of items.filter((x) => x.ai === ai)) {
        const success = r() < Math.min(0.99, Math.max(0.05, (ITEM_RATES[item.id] ?? 0.75) + ability));
        if (success) correct++;
        const correctIdx = item.options.findIndex((o) => o.correct);
        const chosen = success ? correctIdx : (correctIdx + 1 + Math.floor(r() * (item.options.length - 1))) % item.options.length;
        const st = buildStatement({
          base, userId: u!.id, verb: "answered", activity: { path: `${coursePath}/asset/${a.lo_id}/item/${item.id}`, type: "question", name: item.stem.slice(0, 120) },
          parentPath: `${coursePath}/asset/${a.lo_id}`, registration: enr!.id, contractId: snap.contract_id, genomeNodeId: item.node_id, bloomLevel: item.bloom_level,
          choices: item.options.map((o, k) => ({ id: `o${k}`, text: o.text })), correctChoiceId: `o${correctIdx}`,
          result: { response: `o${chosen}`, success, score: { scaled: success ? 1 : 0, raw: success ? 1 : 0, min: 0, max: 1 } }, timestamp: tick(),
        });
        rows.push({ id: st.id, tenantId: T, enrollmentId: enr!.id, userId: u!.id, verb: "answered", objectId: st.object.id, genomeStableId: item.node_id, itemId: item.id, success, scoreScaled: success ? 1 : 0, statement: st, timestamp: new Date(st.timestamp) });
      }
    }
    if (completed) {
      const scaled = correct / items.length;
      const passed = scaled >= snap.pass_mark;
      for (const verb of ["completed", passed ? "passed" : "failed"] as const) {
        const s = buildStatement({ base, userId: u!.id, verb, activity: { path: coursePath, type: "course", name: snap.title }, registration: enr!.id, contractId: snap.contract_id, result: { completion: true, success: passed, score: { scaled: Math.round(scaled * 1000) / 1000, raw: correct, min: 0, max: items.length } }, timestamp: tick() });
        rows.push({ id: s.id, tenantId: T, enrollmentId: enr!.id, userId: u!.id, verb, objectId: s.object.id, success: passed, scoreScaled: scaled, statement: s, timestamp: new Date(s.timestamp) });
      }
    }
  }
  for (let i = 0; i < rows.length; i += 500) await tx.insert(schema.xapiStatements).values(rows.slice(i, i + 500));
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const url = process.argv[2] ?? process.env.DATABASE_OWNER_URL ?? "postgres://prism_owner:prism_owner@localhost:5432/prism";
  const { pool, db } = createDb(url, 2);
  seedDemo(db)
    .then(() => console.log(`\nDemo tenant ready. Tenant: ${DEMO_SLUG}  Password for every demo user: ${DEMO_PASSWORD}`))
    .catch((e) => { console.error(e); process.exitCode = 1; })
    .finally(() => pool.end());
}
