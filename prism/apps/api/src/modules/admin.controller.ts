import { Body, Controller, Delete, Get, Inject, Param, ParseUUIDPipe, Patch, Post, Query } from "@nestjs/common";
import { ApiOperation, ApiTags } from "@nestjs/swagger";
import bcrypt from "bcryptjs";
import { desc, eq } from "drizzle-orm";
import { z } from "zod";
import { schema, withTenant, type Db } from "@prism/db";
import { DEFAULT_HOUSE_STYLE } from "@prism/pedagogy-engine";
import { Can } from "../common/auth.guard";
import { Ctx, type RequestContext } from "../common/context";
import { conflict, parse } from "../common/errors";
import { ROLES } from "../common/permissions";
import { TenantDb } from "../common/tenant-db";
import { OWNER_DB } from "../common/tokens";

const UserBody = z.object({ email: z.email(), name: z.string().min(1).max(200), password: z.string().min(10).max(200).optional(), roles: z.array(z.enum(ROLES).exclude(["super_admin"])).min(1) });
const HouseStyleBody = z.object({
  reading_grade_max: z.number().min(3).max(16), segment_word_max: z.number().int().min(40).max(600), lesson_word_max: z.number().int().min(150).max(3000),
  max_text_blocks_between_retrieval: z.number().int().min(1).max(6), feedback_min_words: z.number().int().min(3).max(40), pass_threshold: z.number().min(0.5).max(1),
}).partial();

@ApiTags("administration")
@Controller()
export class AdminController {
  constructor(@Inject(TenantDb) private tdb: TenantDb, @Inject(OWNER_DB) private owner: Db) {}

  @Get("admin/users")
  @Can("user:manage")
  @ApiOperation({ summary: "List users and roles" })
  users(@Ctx() ctx: RequestContext) {
    return this.tdb.run(ctx, async (tx) => {
      const us = await tx.select({ id: schema.users.id, email: schema.users.email, name: schema.users.name, status: schema.users.status, createdAt: schema.users.createdAt }).from(schema.users);
      const rs = await tx.select().from(schema.userRoles);
      return us.map((u) => ({ ...u, roles: rs.filter((r) => r.userId === u.id).map((r) => r.role) }));
    });
  }

  @Post("admin/users")
  @Can("user:manage")
  @ApiOperation({ summary: "Create a user (SCIM provisioning is a Phase 2 stub)" })
  createUser(@Ctx() ctx: RequestContext, @Body() body: unknown) {
    const b = parse(UserBody, body);
    return this.tdb.run(ctx, async (tx) => {
      const [u] = await tx.insert(schema.users).values({ tenantId: ctx.tenantId, email: b.email.toLowerCase(), name: b.name, passwordHash: b.password ? await bcrypt.hash(b.password, 10) : null }).onConflictDoNothing().returning();
      if (!u) throw conflict("a user with that email already exists");
      await tx.insert(schema.userRoles).values(b.roles.map((role) => ({ tenantId: ctx.tenantId, userId: u.id, role })));
      await this.tdb.audit(tx, ctx, "user.create", "user", u.id, { roles: b.roles });
      return { id: u.id, email: u.email, name: u.name, roles: b.roles };
    });
  }

  @Delete("admin/users/:id")
  @Can("gdpr:manage")
  @ApiOperation({ summary: "GDPR erasure: removes personal data; learning records stay pseudonymous (opaque user id only)" })
  erase(@Ctx() ctx: RequestContext, @Param("id", ParseUUIDPipe) id: string) {
    if (id === ctx.userId) throw conflict("you cannot erase yourself");
    return this.tdb.run(ctx, async (tx) => {
      const [u] = await tx.update(schema.users).set({ email: `erased-${id}@invalid.prism`, name: "Erased user", passwordHash: null, oidcSub: null, status: "erased" }).where(eq(schema.users.id, id)).returning({ id: schema.users.id });
      if (!u) throw conflict("user not found");
      await tx.delete(schema.userRoles).where(eq(schema.userRoles.userId, id));
      await this.tdb.audit(tx, ctx, "gdpr.erase_user", "user", id, {});
      return { erased: id };
    });
  }

  @Get("admin/export")
  @Can("gdpr:manage")
  @ApiOperation({ summary: "Export all tenant data as JSON (data portability). History and benchmarks are included for this tenant only" })
  async exportAll(@Ctx() ctx: RequestContext) {
    return this.tdb.run(ctx, async (tx) => {
      const tables = {
        tenants: schema.tenants, users: schema.users, user_roles: schema.userRoles, outcome_contracts: schema.outcomeContracts, target_behaviors: schema.targetBehaviors,
        diagnosis_sessions: schema.diagnosisSessions, diagnosis_turns: schema.diagnosisTurns, genomes: schema.genomes, genome_snapshots: schema.genomeSnapshots,
        genome_commits: schema.genomeCommits, genome_branches: schema.genomeBranches, approvals: schema.approvals, pathways: schema.pathways,
        learning_objects: schema.learningObjects, lo_node_links: schema.loNodeLinks, lo_versions: schema.loVersions, pedagogy_reports: schema.pedagogyReports,
        publications: schema.publications, enrollments: schema.enrollments, xapi_statements: schema.xapiStatements, audit_log: schema.auditLog, ai_runs: schema.aiRuns,
      };
      const out: Record<string, unknown[]> = {};
      for (const [name, t] of Object.entries(tables)) {
        const rows = (await tx.select().from(t as typeof schema.users)) as Record<string, unknown>[];
        out[name] = name === "users" ? rows.map(({ passwordHash: _ph, ...r }) => r) : rows;
      }
      await this.tdb.audit(tx, ctx, "gdpr.export", "tenant", ctx.tenantId, { tables: Object.keys(out).length });
      return { exported_at: new Date().toISOString(), format: "prism-export/0.1", data: out };
    });
  }

  @Get("admin/settings")
  @Can("settings:manage")
  @ApiOperation({ summary: "Tenant settings (house style, branding)" })
  settings(@Ctx() ctx: RequestContext) {
    return this.tdb.run(ctx, async (tx) => {
      const [t] = await tx.select().from(schema.tenants);
      const s = (t!.settings ?? {}) as { house_style?: object };
      return { ...s, house_style: { ...DEFAULT_HOUSE_STYLE, ...s.house_style } };
    });
  }

  @Patch("admin/settings")
  @Can("settings:manage")
  @ApiOperation({ summary: "Update the house style the Pedagogy Engine scores against" })
  updateSettings(@Ctx() ctx: RequestContext, @Body() body: unknown) {
    const b = parse(z.object({ house_style: HouseStyleBody.optional(), branding: z.object({ product_name: z.string().max(60).optional(), accent: z.string().regex(/^#[0-9a-f]{6}$/i).optional() }).optional() }), body);
    return this.tdb.run(ctx, async (tx) => {
      const [t] = await tx.select().from(schema.tenants);
      const cur = (t!.settings ?? {}) as Record<string, Record<string, unknown>>;
      const next = { ...cur, house_style: { ...cur.house_style, ...b.house_style }, branding: { ...cur.branding, ...b.branding } };
      await tx.update(schema.tenants).set({ settings: next }).where(eq(schema.tenants.id, ctx.tenantId));
      await this.tdb.audit(tx, ctx, "settings.update", "tenant", ctx.tenantId, b);
      return next;
    });
  }

  @Get("audit")
  @Can("audit:view")
  @ApiOperation({ summary: "Audit log (append-only)" })
  audit(@Ctx() ctx: RequestContext, @Query("limit") limit = "200") {
    return this.tdb.run(ctx, async (tx) =>
      (await tx.select({ a: schema.auditLog, actor: schema.users.name }).from(schema.auditLog).leftJoin(schema.users, eq(schema.users.id, schema.auditLog.actorId)).orderBy(desc(schema.auditLog.id)).limit(Math.min(1000, Number(limit) || 200)))
        .map((r) => ({ ...r.a, actorName: r.actor })),
    );
  }

  @Get("ai-runs")
  @Can("ai_runs:view")
  @ApiOperation({ summary: "AI call log: prompt id+version, model, tokens, latency, status" })
  aiRuns(@Ctx() ctx: RequestContext) {
    return this.tdb.run(ctx, (tx) =>
      tx.select({ id: schema.aiRuns.id, task: schema.aiRuns.task, promptId: schema.aiRuns.promptId, promptVersion: schema.aiRuns.promptVersion, provider: schema.aiRuns.provider, model: schema.aiRuns.model, inputTokens: schema.aiRuns.inputTokens, outputTokens: schema.aiRuns.outputTokens, latencyMs: schema.aiRuns.latencyMs, status: schema.aiRuns.status, error: schema.aiRuns.error, createdAt: schema.aiRuns.createdAt })
        .from(schema.aiRuns).orderBy(desc(schema.aiRuns.createdAt)).limit(300),
    );
  }

  @Post("platform/tenants")
  @Can("tenant:create")
  @ApiOperation({ summary: "Super admin: create a tenant with its first tenant admin" })
  async createTenant(@Ctx() ctx: RequestContext, @Body() body: unknown) {
    const b = parse(z.object({ slug: z.string().regex(/^[a-z0-9-]{2,40}$/), name: z.string().min(2).max(200), data_region: z.enum(["us", "eu"]).default("us"), admin: UserBody.omit({ roles: true }).extend({ password: z.string().min(10) }) }), body);
    const [t] = await this.owner.insert(schema.tenants).values({ slug: b.slug, name: b.name, dataRegion: b.data_region, settings: { house_style: DEFAULT_HOUSE_STYLE } }).onConflictDoNothing().returning();
    if (!t) throw conflict("slug taken");
    await withTenant(this.owner, t.id, async (tx) => {
      const [u] = await tx.insert(schema.users).values({ tenantId: t.id, email: b.admin.email.toLowerCase(), name: b.admin.name, passwordHash: await bcrypt.hash(b.admin.password, 10) }).returning();
      await tx.insert(schema.userRoles).values({ tenantId: t.id, userId: u!.id, role: "tenant_admin" });
      await tx.insert(schema.benchmarkConsents).values({ tenantId: t.id, optedIn: false });
      await tx.insert(schema.auditLog).values({ tenantId: t.id, actorId: null, action: "tenant.create", subjectType: "tenant", subjectId: t.id, details: { by_platform_user: ctx.userId } });
    });
    return { id: t.id, slug: t.slug };
  }
}

