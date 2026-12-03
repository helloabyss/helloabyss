/**
 * PRISM Phase 1 schema. Every tenant-scoped table carries tenant_id and is
 * protected by Postgres row-level security (see migrations/*_rls.sql).
 *
 * Traceability is enforced by NOT NULL foreign keys: a genome needs a
 * contract, a pathway needs a genome commit, a learning object needs a
 * pathway AND at least one genome node (deferred constraint trigger).
 */
import { sql } from "drizzle-orm";
import {
  bigserial, boolean, customType, date, foreignKey, index, integer, jsonb, numeric, pgEnum, pgTable,
  primaryKey, text, timestamp, unique, uuid,
} from "drizzle-orm/pg-core";

const vector = customType<{ data: number[]; driverData: string; config: { dimensions: number } }>({
  dataType: (c) => `vector(${c?.dimensions ?? 1024})`,
  toDriver: (v) => `[${v.join(",")}]`,
  fromDriver: (v) => JSON.parse(v),
});

const id = () => uuid("id").primaryKey().default(sql`gen_random_uuid()`);
const tenantId = () => uuid("tenant_id").notNull().references(() => tenants.id, { onDelete: "cascade" });
const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();

export const roleEnum = pgEnum("prism_role", ["super_admin", "tenant_admin", "designer", "sme", "manager", "learner", "executive"]);
export const contractStatus = pgEnum("contract_status", ["draft", "diagnosing", "proposed", "signed", "not_training", "archived"]);
export const kpiDirection = pgEnum("kpi_direction", ["decrease", "increase"]);
export const approvalStatus = pgEnum("approval_status", ["pending", "approved", "rejected", "withdrawn"]);
export const approvalSubject = pgEnum("approval_subject", ["contract", "genome_merge", "asset"]);
export const loKind = pgEnum("lo_kind", ["micro_lesson", "assessment"]);
export const loStatus = pgEnum("lo_status", ["draft", "needs_review", "in_review", "approved", "published"]);
export const pubKind = pgEnum("publication_kind", ["scorm12", "hosted"]);

// ------------------------------------------------------------------ tenancy & identity
export const tenants = pgTable("tenants", {
  id: id(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  /** house_style, xapi_base, branding (white-label), oidc settings */
  settings: jsonb("settings").notNull().default({}),
  dataRegion: text("data_region").notNull().default("us"),
  demo: boolean("demo").notNull().default(false),
  createdAt: createdAt(),
});

export const users = pgTable("users", {
  id: id(),
  tenantId: tenantId(),
  email: text("email").notNull(),
  name: text("name").notNull(),
  passwordHash: text("password_hash"),
  oidcSub: text("oidc_sub"),
  status: text("status").notNull().default("active"),
  createdAt: createdAt(),
}, (t) => [unique().on(t.tenantId, t.email), unique().on(t.id, t.tenantId)]);

export const userRoles = pgTable("user_roles", {
  tenantId: tenantId(),
  userId: uuid("user_id").notNull(),
  role: roleEnum("role").notNull(),
}, (t) => [
  primaryKey({ columns: [t.userId, t.role] }),
  foreignKey({ columns: [t.userId, t.tenantId], foreignColumns: [users.id, users.tenantId] }).onDelete("cascade"),
]);

// ------------------------------------------------------------------ analysis
export const outcomeContracts = pgTable("outcome_contracts", {
  id: id(),
  tenantId: tenantId(),
  title: text("title").notNull(),
  kpiName: text("kpi_name").notNull(),
  kpiUnit: text("kpi_unit").notNull(),
  kpiDirection: kpiDirection("kpi_direction").notNull(),
  baseline: numeric("baseline", { mode: "number" }).notNull(),
  target: numeric("target", { mode: "number" }).notNull(),
  deadline: date("deadline").notNull(),
  audience: text("audience").notNull(),
  audienceSize: integer("audience_size"),
  businessContext: text("business_context").notNull().default(""),
  constraints: jsonb("constraints").notNull().default([]),
  status: contractStatus("status").notNull().default("draft"),
  recommendedIntervention: text("recommended_intervention"),
  diagnosisSummary: jsonb("diagnosis_summary"),
  createdBy: uuid("created_by").notNull(),
  signedBy: uuid("signed_by"),
  signedAt: timestamp("signed_at", { withTimezone: true }),
  createdAt: createdAt(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index().on(t.tenantId, t.status), unique().on(t.id, t.tenantId)]);

export const targetBehaviors = pgTable("target_behaviors", {
  id: id(),
  tenantId: tenantId(),
  contractId: uuid("contract_id").notNull(),
  description: text("description").notNull(),
  metric: text("metric"),
  position: integer("position").notNull().default(0),
}, (t) => [foreignKey({ columns: [t.contractId, t.tenantId], foreignColumns: [outcomeContracts.id, outcomeContracts.tenantId] }).onDelete("cascade")]);

export const diagnosisSessions = pgTable("diagnosis_sessions", {
  id: id(),
  tenantId: tenantId(),
  contractId: uuid("contract_id").notNull(),
  status: text("status").notNull().default("active"),
  provider: text("provider").notNull(),
  bemState: jsonb("bem_state").notNull(),
  currentQuestion: jsonb("current_question"),
  outcome: jsonb("outcome"),
  createdBy: uuid("created_by").notNull(),
  createdAt: createdAt(),
  completedAt: timestamp("completed_at", { withTimezone: true }),
}, (t) => [
  foreignKey({ columns: [t.contractId, t.tenantId], foreignColumns: [outcomeContracts.id, outcomeContracts.tenantId] }).onDelete("cascade"),
  unique().on(t.id, t.tenantId),
]);

export const diagnosisTurns = pgTable("diagnosis_turns", {
  id: id(),
  tenantId: tenantId(),
  sessionId: uuid("session_id").notNull(),
  seq: integer("seq").notNull(),
  question: jsonb("question").notNull(),
  answer: text("answer").notNull(),
  optionIndex: integer("option_index"),
  stateAfter: jsonb("state_after").notNull(),
  aiRunId: uuid("ai_run_id"),
  createdAt: createdAt(),
}, (t) => [
  foreignKey({ columns: [t.sessionId, t.tenantId], foreignColumns: [diagnosisSessions.id, diagnosisSessions.tenantId] }).onDelete("cascade"),
  unique().on(t.sessionId, t.seq),
]);

// ------------------------------------------------------------------ design: the genome
export const genomes = pgTable("genomes", {
  id: id(),
  tenantId: tenantId(),
  contractId: uuid("contract_id").notNull().unique(),
  title: text("title").notNull(),
  createdAt: createdAt(),
}, (t) => [
  foreignKey({ columns: [t.contractId, t.tenantId], foreignColumns: [outcomeContracts.id, outcomeContracts.tenantId] }).onDelete("restrict"),
  unique().on(t.id, t.tenantId),
]);

/** Content-addressed, immutable genome versions. */
export const genomeSnapshots = pgTable("genome_snapshots", {
  tenantId: tenantId(),
  hash: text("hash").notNull(),
  content: jsonb("content").notNull(),
  createdAt: createdAt(),
}, (t) => [primaryKey({ columns: [t.tenantId, t.hash] })]);

export const genomeCommits = pgTable("genome_commits", {
  id: id(),
  tenantId: tenantId(),
  genomeId: uuid("genome_id").notNull(),
  snapshotHash: text("snapshot_hash").notNull(),
  parentIds: uuid("parent_ids").array().notNull().default(sql`'{}'::uuid[]`),
  authorId: uuid("author_id").notNull(),
  message: text("message").notNull(),
  aiRunId: uuid("ai_run_id"),
  createdAt: createdAt(),
}, (t) => [
  foreignKey({ columns: [t.genomeId, t.tenantId], foreignColumns: [genomes.id, genomes.tenantId] }).onDelete("cascade"),
  foreignKey({ columns: [t.tenantId, t.snapshotHash], foreignColumns: [genomeSnapshots.tenantId, genomeSnapshots.hash] }),
  index().on(t.genomeId),
  unique().on(t.id, t.tenantId),
]);

export const genomeBranches = pgTable("genome_branches", {
  id: id(),
  tenantId: tenantId(),
  genomeId: uuid("genome_id").notNull(),
  name: text("name").notNull(),
  headCommitId: uuid("head_commit_id").notNull(),
  isProtected: boolean("is_protected").notNull().default(false),
  createdBy: uuid("created_by").notNull(),
  createdAt: createdAt(),
}, (t) => [
  foreignKey({ columns: [t.genomeId, t.tenantId], foreignColumns: [genomes.id, genomes.tenantId] }).onDelete("cascade"),
  foreignKey({ columns: [t.headCommitId, t.tenantId], foreignColumns: [genomeCommits.id, genomeCommits.tenantId] }),
  unique().on(t.genomeId, t.name),
]);

/**
 * Every stable_id ever committed in a genome. Learning objects link here,
 * which makes "every asset traces to a competency" a foreign-key fact.
 */
export const genomeNodeRegistry = pgTable("genome_node_registry", {
  tenantId: tenantId(),
  genomeId: uuid("genome_id").notNull(),
  stableId: text("stable_id").notNull(),
  firstCommitId: uuid("first_commit_id").notNull(),
  /** STUB (Phase 3): semantic search embeddings. Nullable until an embedding provider is configured. */
  embedding: vector("embedding", { dimensions: 1024 }),
}, (t) => [
  primaryKey({ columns: [t.genomeId, t.stableId] }),
  foreignKey({ columns: [t.genomeId, t.tenantId], foreignColumns: [genomes.id, genomes.tenantId] }).onDelete("cascade"),
]);

export const approvals = pgTable("approvals", {
  id: id(),
  tenantId: tenantId(),
  subjectType: approvalSubject("subject_type").notNull(),
  subjectId: uuid("subject_id").notNull(),
  payload: jsonb("payload").notNull().default({}),
  status: approvalStatus("status").notNull().default("pending"),
  requestedBy: uuid("requested_by").notNull(),
  decidedBy: uuid("decided_by"),
  decidedAt: timestamp("decided_at", { withTimezone: true }),
  comment: text("comment"),
  createdAt: createdAt(),
}, (t) => [index().on(t.tenantId, t.status)]);

// ------------------------------------------------------------------ development
export const pathways = pgTable("pathways", {
  id: id(),
  tenantId: tenantId(),
  contractId: uuid("contract_id").notNull(),
  genomeId: uuid("genome_id").notNull(),
  builtFromCommitId: uuid("built_from_commit_id").notNull(),
  title: text("title").notNull(),
  status: text("status").notNull().default("draft"),
  createdBy: uuid("created_by").notNull(),
  createdAt: createdAt(),
}, (t) => [
  foreignKey({ columns: [t.contractId, t.tenantId], foreignColumns: [outcomeContracts.id, outcomeContracts.tenantId] }),
  foreignKey({ columns: [t.genomeId, t.tenantId], foreignColumns: [genomes.id, genomes.tenantId] }),
  foreignKey({ columns: [t.builtFromCommitId, t.tenantId], foreignColumns: [genomeCommits.id, genomeCommits.tenantId] }),
  unique().on(t.id, t.tenantId),
]);

export const learningObjects = pgTable("learning_objects", {
  id: id(),
  tenantId: tenantId(),
  pathwayId: uuid("pathway_id").notNull(),
  kind: loKind("kind").notNull(),
  title: text("title").notNull(),
  position: integer("position").notNull(),
  currentVersion: integer("current_version").notNull().default(1),
  status: loStatus("status").notNull().default("draft"),
  createdAt: createdAt(),
}, (t) => [
  foreignKey({ columns: [t.pathwayId, t.tenantId], foreignColumns: [pathways.id, pathways.tenantId] }).onDelete("cascade"),
  unique().on(t.id, t.tenantId),
]);

export const loNodeLinks = pgTable("lo_node_links", {
  tenantId: tenantId(),
  loId: uuid("lo_id").notNull(),
  genomeId: uuid("genome_id").notNull(),
  stableId: text("stable_id").notNull(),
}, (t) => [
  primaryKey({ columns: [t.loId, t.stableId] }),
  foreignKey({ columns: [t.loId, t.tenantId], foreignColumns: [learningObjects.id, learningObjects.tenantId] }).onDelete("cascade"),
  foreignKey({ columns: [t.genomeId, t.stableId], foreignColumns: [genomeNodeRegistry.genomeId, genomeNodeRegistry.stableId] }),
]);

export const loVersions = pgTable("lo_versions", {
  id: id(),
  tenantId: tenantId(),
  loId: uuid("lo_id").notNull(),
  version: integer("version").notNull(),
  content: jsonb("content").notNull(),
  source: text("source").notNull(), // generated | auto_revised | human_edit
  aiRunId: uuid("ai_run_id"),
  createdBy: uuid("created_by").notNull(),
  createdAt: createdAt(),
}, (t) => [
  foreignKey({ columns: [t.loId, t.tenantId], foreignColumns: [learningObjects.id, learningObjects.tenantId] }).onDelete("cascade"),
  unique().on(t.loId, t.version),
  unique().on(t.id, t.tenantId),
]);

export const pedagogyReports = pgTable("pedagogy_reports", {
  id: id(),
  tenantId: tenantId(),
  loVersionId: uuid("lo_version_id").notNull(),
  engineVersion: text("engine_version").notNull(),
  overallScore: numeric("overall_score", { mode: "number" }).notNull(),
  passed: boolean("passed").notNull(),
  results: jsonb("results").notNull(),
  revisionRound: integer("revision_round").notNull().default(0),
  appliedFixes: jsonb("applied_fixes").notNull().default([]),
  createdAt: createdAt(),
}, (t) => [foreignKey({ columns: [t.loVersionId, t.tenantId], foreignColumns: [loVersions.id, loVersions.tenantId] }).onDelete("cascade")]);

// ------------------------------------------------------------------ implementation
export const publications = pgTable("publications", {
  id: id(),
  tenantId: tenantId(),
  pathwayId: uuid("pathway_id").notNull(),
  kind: pubKind("kind").notNull(),
  token: text("token").notNull().unique(),
  /** Frozen asset contents at publish time — what learners actually received. */
  snapshot: jsonb("snapshot").notNull(),
  createdBy: uuid("created_by").notNull(),
  createdAt: createdAt(),
  revokedAt: timestamp("revoked_at", { withTimezone: true }),
}, (t) => [
  foreignKey({ columns: [t.pathwayId, t.tenantId], foreignColumns: [pathways.id, pathways.tenantId] }),
  unique().on(t.id, t.tenantId),
]);

export const enrollments = pgTable("enrollments", {
  /** Also the xAPI context.registration. */
  id: id(),
  tenantId: tenantId(),
  publicationId: uuid("publication_id").notNull(),
  userId: uuid("user_id").notNull(),
  status: text("status").notNull().default("enrolled"),
  enrolledAt: timestamp("enrolled_at", { withTimezone: true }).notNull().defaultNow(),
  startedAt: timestamp("started_at", { withTimezone: true }),
  completedAt: timestamp("completed_at", { withTimezone: true }),
}, (t) => [
  foreignKey({ columns: [t.publicationId, t.tenantId], foreignColumns: [publications.id, publications.tenantId] }),
  foreignKey({ columns: [t.userId, t.tenantId], foreignColumns: [users.id, users.tenantId] }).onDelete("cascade"),
  unique().on(t.publicationId, t.userId),
]);

// ------------------------------------------------------------------ evaluation & audit
export const xapiStatements = pgTable("xapi_statements", {
  id: uuid("id").primaryKey(),
  tenantId: tenantId(),
  enrollmentId: uuid("enrollment_id"),
  userId: uuid("user_id"),
  verb: text("verb").notNull(),
  objectId: text("object_id").notNull(),
  genomeStableId: text("genome_stable_id"),
  itemId: text("item_id"),
  success: boolean("success"),
  scoreScaled: numeric("score_scaled", { mode: "number" }),
  statement: jsonb("statement").notNull(),
  timestamp: timestamp("timestamp", { withTimezone: true }).notNull(),
  storedAt: timestamp("stored_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index().on(t.tenantId, t.verb), index().on(t.enrollmentId), index().on(t.tenantId, t.genomeStableId)]);

export const auditLog = pgTable("audit_log", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  tenantId: tenantId(),
  actorId: uuid("actor_id"),
  action: text("action").notNull(),
  subjectType: text("subject_type").notNull(),
  subjectId: text("subject_id"),
  details: jsonb("details").notNull().default({}),
  createdAt: createdAt(),
}, (t) => [index().on(t.tenantId, t.createdAt)]);

export const aiRuns = pgTable("ai_runs", {
  id: id(),
  tenantId: tenantId(),
  task: text("task").notNull(),
  taskClass: text("task_class").notNull(),
  promptId: text("prompt_id").notNull(),
  promptVersion: integer("prompt_version").notNull(),
  provider: text("provider").notNull(),
  model: text("model").notNull(),
  inputHash: text("input_hash").notNull(),
  input: jsonb("input"),
  output: jsonb("output"),
  inputTokens: integer("input_tokens"),
  outputTokens: integer("output_tokens"),
  latencyMs: integer("latency_ms").notNull(),
  status: text("status").notNull(),
  error: text("error"),
  createdBy: uuid("created_by"),
  createdAt: createdAt(),
});

/** RESERVED (Phase 3): Benchmark Graph opt-in. Default is OFF; nothing reads this in Phase 1. */
export const benchmarkConsents = pgTable("benchmark_consents", {
  tenantId: uuid("tenant_id").primaryKey().references(() => tenants.id, { onDelete: "cascade" }),
  optedIn: boolean("opted_in").notNull().default(false),
  scope: jsonb("scope").notNull().default({}),
  decidedBy: uuid("decided_by"),
  decidedAt: timestamp("decided_at", { withTimezone: true }),
});

/** RESERVED (Phase 3): business KPI observations from integrations. Phase 1 stores the baseline only. */
export const kpiSeries = pgTable("kpi_series", {
  id: id(),
  tenantId: tenantId(),
  contractId: uuid("contract_id").notNull(),
  observedAt: date("observed_at").notNull(),
  value: numeric("value", { mode: "number" }).notNull(),
  source: text("source").notNull(),
}, (t) => [foreignKey({ columns: [t.contractId, t.tenantId], foreignColumns: [outcomeContracts.id, outcomeContracts.tenantId] }).onDelete("cascade")]);
