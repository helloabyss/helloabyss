# PRISM data model (Phase 1)

Source of truth: [`packages/db/src/schema.ts`](../packages/db/src/schema.ts) (Drizzle) and the migrations in
[`packages/db/migrations/`](../packages/db/migrations/). `0000_init.sql` is generated; `0001_rls.sql` is hand-written
(Row-Level Security, triggers, grants).

## Entity-relationship diagram

Every table except `tenants` carries `tenant_id`. Foreign keys between tenant tables are **composite**
`(id, tenant_id)`, so a row can never point at another tenant's row even if application code had a bug.
Those composite keys are omitted below for readability.

```mermaid
erDiagram
    tenants ||--o{ users : has
    users ||--o{ user_roles : "has roles"
    tenants ||--o| benchmark_consents : "opt-in (reserved)"

    outcome_contracts ||--o{ target_behaviors : "behaviours that move the KPI"
    outcome_contracts ||--o{ diagnosis_sessions : "diagnosed by"
    diagnosis_sessions ||--o{ diagnosis_turns : "Q&A turns"
    diagnosis_turns }o--o| ai_runs : "scored by"
    outcome_contracts ||--o{ kpi_series : "baseline (+ Phase 3 observations)"

    outcome_contracts ||--o| genomes : "designed as"
    genomes ||--o{ genome_commits : history
    genome_commits }o--|| genome_snapshots : "content (by hash)"
    genomes ||--o{ genome_branches : "branches (main protected)"
    genome_branches }o--|| genome_commits : head
    genomes ||--o{ genome_node_registry : "stable node ids (+ embedding stub)"

    genomes ||--o{ pathways : "built from a commit"
    outcome_contracts ||--o{ pathways : "serves"
    pathways ||--o{ learning_objects : contains
    learning_objects ||--|{ lo_node_links : "traces to >= 1 genome node"
    learning_objects ||--o{ lo_versions : versions
    lo_versions ||--o{ pedagogy_reports : "scored (one row per revision round)"

    pathways ||--o{ publications : "published as hosted / SCORM 1.2"
    publications ||--o{ enrollments : "learners"
    enrollments ||--o{ xapi_statements : "xAPI 1.0.3"

    approvals }o--|| users : "requested / decided by"
    audit_log }o--o| users : actor
```

## Tables

| Table | Purpose | Notes |
|---|---|---|
| `tenants` | Client organisations | `settings` holds house style + branding; `demo` flags fictional data; `data_region` (us/eu) |
| `users`, `user_roles` | People and their roles (7 roles, enum `prism_role`) | Email unique per tenant; `oidc_sub` for SSO; GDPR erasure overwrites personal fields and sets `status='erased'` |
| `outcome_contracts` | The root of every trace: KPI, baseline, target, deadline, audience, constraints | Status: `draft → diagnosing → proposed → signed`, or `not_training` (Honesty Engine). Signed contracts can't be edited |
| `target_behaviors` | Observable behaviours expected to move the KPI | |
| `diagnosis_sessions`, `diagnosis_turns` | The adaptive performance-gap interview | `bem_state` = six Behavior Engineering Model cells; `outcome` = routing decision; each turn links to its `ai_runs` row |
| `genomes` | One competency genome per contract | |
| `genome_snapshots` | Immutable, content-addressed genome content | PK `(tenant_id, hash)`; hash = sha256 of canonical JSON, so identical content is stored once |
| `genome_commits` | Commit DAG (`parent_ids[]`; 2 parents = merge) | Immutable (trigger) |
| `genome_branches` | Named refs; `main` is protected | Moved with optimistic concurrency (`expected_head`) |
| `genome_node_registry` | Every `stable_id` ever used in a genome, first commit seen | `embedding vector(1024)` column is a **stub** — nothing writes it in Phase 1 |
| `approvals` | Human gates: contract sign-off, genome merge, asset publish | Separation of duties enforced in the API: requester ≠ decider |
| `pathways` | Generated set of learning objects built from a specific genome commit | `status` reports progress (`generating:n/total`) |
| `learning_objects` | Lessons and assessments | Deferred constraint trigger: must link to ≥ 1 genome node at commit time |
| `lo_node_links` | Asset ↔ genome node traceability | Drives the gap heatmap |
| `lo_versions` | Every version of an asset (`generated`, `auto_revised`, `human_edit`) | Links to the `ai_runs` row that produced it |
| `pedagogy_reports` | Pedagogy Engine output per version and revision round | Records engine version, per-rule results, fixes applied |
| `publications` | Immutable snapshot of an approved pathway | `hosted` (opaque token URL) or `scorm12` |
| `enrollments` | Learner ↔ publication; the id is the xAPI `registration` | |
| `xapi_statements` | Statements built and validated server-side | Actor is an opaque `account` (tenant home page + user uuid), never an email; denormalised `verb`, `item_id`, `genome_stable_id`, `success` for analytics |
| `audit_log` | Every material action | Append-only (trigger + revoked privileges) |
| `ai_runs` | Every AI call: task, prompt id + version, provider, model, tokens, latency, status, input/output | Append-only |
| `benchmark_consents` | **Reserved (Phase 3)** — Benchmark Graph opt-in, default off | Nothing reads it in Phase 1 |
| `kpi_series` | **Reserved (Phase 3)** — KPI observations; Phase 1 stores the baseline only | |

## Tenant isolation (defence in depth)

1. **Database roles.** Migrations run as `prism_owner` (owns tables, `BYPASSRLS`). The API connects as `prism_app`
   (`NOBYPASSRLS`, no DDL, no `UPDATE/DELETE` on append-only tables, no writes to `tenants` except `settings`).
2. **Row-Level Security, forced** on every tenant table:
   `USING (tenant_id = prism_current_tenant()) WITH CHECK (tenant_id = prism_current_tenant())`.
   `prism_current_tenant()` reads `current_setting('app.tenant_id', true)`; with no setting, no rows match.
3. **Per-request transaction.** `withTenant(db, tenantId, fn)` (`packages/db/src/index.ts`) opens a transaction and runs
   `set_config('app.tenant_id', $1, true)` — transaction-local, so pooled connections can't leak context.
4. **Tenant from the token only.** The JWT carries `tid`; the API never reads a tenant id from the request.
5. **Composite foreign keys** `(id, tenant_id)` make cross-tenant references impossible.
6. **Login before a tenant context exists** uses `prism_tenant_by_slug()`, a `SECURITY DEFINER` function that returns
   only `id, slug, name` for one slug.

Covered by `apps/api/test/api.test.ts` → *tenant isolation* (API level and raw SQL as the app role).

## Integrity rules enforced in the database

| Rule | Mechanism |
|---|---|
| Audit log and AI call log can't be edited or deleted | `prism_append_only()` trigger + `REVOKE UPDATE, DELETE` |
| Genome history can't be rewritten | Same trigger on `genome_commits`, `genome_snapshots` |
| Every learning object traces to the genome | `lo_requires_node` / `lo_link_removal` deferred constraint triggers |
| xAPI statements are immutable | `REVOKE UPDATE, DELETE` from the app role |

Removing a whole tenant (demo reset, tests, off-boarding) is an owner-only operation: `dropTenant()` suspends the
append-only triggers inside one transaction.
