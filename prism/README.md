# PRISM — the instructional design OS that starts from the business outcome

PRISM takes a corporate training need from a business problem to a published, measured learning pathway. It follows
**ADDIE**, but every phase traces back to a signed **Outcome Contract**, a KPI with a baseline and a target, and the
system will tell you when training is *not* the fix.

> **This is Phase 1 (MVP).** Tenancy, auth, RBAC and OIDC; the Outcome Contract with the diagnosis interview (Honesty Engine);
> the Competency Genome editor with Git-style versioning; lesson and assessment generation checked by Pedagogy Engine v1
> (10 cited rules); SCORM 1.2 and a hosted player; completion and item analytics. Everything not yet built is listed
> under [What is stubbed](#what-is-stubbed). The same list appears in the app and from `GET /meta`.

**Docs:** [Data model & ERD](docs/SCHEMA.md) · [API reference](docs/API.md) ([OpenAPI](docs/openapi.json)) · [Why we win](docs/WHY-WE-WIN.md) · [Genome format](packages/genome-schema/README.md)

---

## The 10-minute demo

The seed creates a **fictional** logistics company, *Northline Freight*, that is fixing delivery-driver safety incidents.
Every screen carries a "Fictional demo data" banner. Every demo account uses organisation `northline` and password
`prism-demo-2026`.

| Step | Sign in as | What to look at |
|---|---|---|
| 1. Analyse | `maya@northline.example` (designer) | **Cut preventable delivery-van incidents**: 4.1 → 2.5 incidents per million miles. Read the diagnosis transcript and the six-cell Behavior Engineering Model chart. The verdict is *mixed*: training, plus camera repairs, feedback and incentive fixes. |
| 2. Honesty Engine | same | **Reduce late proof-of-delivery uploads**: closed as *not training*, because the scanners lose signal. Then open **Improve first-time delivery success** and run the interview yourself. |
| 3. Design | same | Open the genome. The gap heatmap shows red nodes that have no learning asset yet. Look at the **History** tab (a fast-forward merge, a three-way merge and an open branch) and the **Node list** (an accessible alternative to the canvas). Create a branch, edit a node, commit and request a merge. |
| 4. Approve | `alex@northline.example` (second designer) | Under **Approvals**, the `rain-and-dark → main` merge request is waiting. Maya can't approve her own requests (separation of duties). |
| 5. Develop | `maya@…` | Open pathway **Safe driving essentials**, then **Report a camera or sensor fault**. Round 0 scored 78% and failed retrieval practice, worked-example fading and spacing. The engine revised it automatically to 100%. Each rule shows its citation. |
| 6. Implement | `learner@northline.example` | **My learning** → take the course. Each answer becomes a server-built xAPI statement. Designers can download the SCORM 1.2 zip from the pathway page. |
| 7. Evaluate | `lee@northline.example` (manager) | **Analytics**: the funnel (120 drivers, about 104 started, 92 completed), mastery by genome node, item difficulty and discrimination with flags, and the critical nodes that have no assessment. |
| Admin | `admin@northline.example` | Users and GDPR erase, the append-only audit log, every AI call with its prompt and model version, the house style the engine scores against, and full data export. |

`jordan@northline.example` (executive) signs contracts. `sam@northline.example` (SME) approves assets.

## Run it

Requirements: Node ≥ 22, pnpm 10, PostgreSQL 16 with the `pgvector` extension.

```bash
cd prism
pnpm install
cp .env.example .env                       # defaults work locally
docker compose up -d                       # or use your own Postgres 16 + pgvector
PG_SUPERUSER_URL=postgres://postgres:postgres@localhost:5432/postgres pnpm db:setup   # roles, DBs, migrations
pnpm --filter @prism/db exec tsx scripts/migrate.ts postgres://prism_owner:prism_owner@localhost:5432/prism_test
pnpm db:seed                               # fictional Northline Freight tenant (safe to re-run)
pnpm dev:api                               # http://localhost:4000  (OpenAPI UI at /docs)
pnpm dev:web                               # http://localhost:3000
```

Without `PG_SUPERUSER_URL`, `db:setup` runs `psql` as the local `postgres` OS user.

**AI provider.** By default PRISM runs a **deterministic offline provider**: template content with visible
`[SME to supply …]` placeholders and scripted diagnosis scoring. The UI says so on every page. To use Claude, set
`ANTHROPIC_API_KEY`, or `PRISM_AI_PROVIDER=claude`. The routing is in `packages/ai/src/claude.ts`:

| Task class | Used for | Model |
|---|---|---|
| reasoning | diagnosis turns, genome drafting | `claude-opus-5-5` |
| generation | lessons, assessments, revisions | `claude-haiku-5-5` |
| judge | AI rule judges (can only lower a score) | `claude-haiku-5-5` |

## Tests

```bash
pnpm test        # 73 tests: genome versioning, pedagogy scoring maths, xAPI, SCORM, AI service,
                 # analytics maths, and API integration against prism_test (tenant isolation, RLS,
                 # separation of duties, the full contract → publish → learner → analytics loop)
pnpm typecheck
pnpm build:web && pnpm start:web &   # with the API running and a fresh seed:
pnpm e2e         # Playwright smoke journeys + axe WCAG 2.2 A/AA scan (fails on serious/critical issues)
```

The brief asks for a test of the **ROI calculation**. ROI is a Phase 3 feature and Phase 1 computes no ROI figure, so that
test arrives with the feature. The "scoring rubric maths" tests cover the Pedagogy Engine's rubric.
Scenario-simulator rubrics are Phase 2.

## Architecture

```
prism/
├── packages/
│   ├── genome-schema/     Open Competency Genome format (Zod + JSON Schema). Apache-2.0.
│   ├── genome-vcs/        Git-style versioning: content hashing, diff, 3-way merge, DAG. Pure functions.
│   ├── pedagogy-engine/   P1–P10 rules with citations, scoring. Pure, licensable separately.
│   ├── ai/                Model-agnostic AI service: prompts (versioned), Claude + offline providers,
│   │                      diagnosis question bank + routing rule, structural autofix.
│   ├── xapi/              xAPI 1.0.3 statement builder + validator.
│   ├── scorm/             SCORM 1.2 package builder + runtime.
│   └── db/                Drizzle schema, migrations (incl. RLS), tenant-scoped access, demo seed.
├── apps/
│   ├── api/               NestJS 11 REST API (+ OpenAPI). Every UI action is an API call.
│   └── web/               Next.js 15 (App Router) + React Flow + Tailwind 4.
└── docs/                  SCHEMA.md, API.md, openapi.json, WHY-WE-WIN.md
```

The ADDIE loop maps to modules like this:
- **Analyse:** `contracts.controller` and `ai/diagnosis.ts`.
- **Design:** `genomes.controller`, `genome.service` and `genome-vcs`.
- **Develop:** `pathways.controller`, `pathway.service` and `pedagogy-engine`.
- **Implement:** `publications.controller`, `scorm` and `xapi`.
- **Evaluate:** `analytics.controller` and `analytics.ts`.
- **Human gates:** `approvals.controller`.

### Architecture decisions

**ADR-1 — Monorepo of pure packages around a thin API.** The moats (genome format, versioning, Pedagogy Engine) are
framework-free TypeScript packages with their own tests. They can be licensed, open-sourced or reused (for example a
future public genome viewer) without pulling in the app. pnpm workspaces consume them as TS source, which avoids a build
step in development.

**ADR-2 — Tenant isolation in the database, not only in code.** The API connects as a non-owner role. Every tenant
table has *forced* Row-Level Security keyed on a transaction-local setting, and foreign keys are composite
`(id, tenant_id)`. A missing `WHERE tenant_id = …` in application code still can't leak data. The tests prove it with raw
SQL as the app role. See [SCHEMA.md](docs/SCHEMA.md#tenant-isolation-defence-in-depth).

**ADR-3 — The AI scores and drafts; fixed rules decide.** Diagnosis routing (`decide()`) and asset pass/fail
(`scoreAsset`) are deterministic, inspectable code. Models fill in the scores, the content and the optional judges, and
judges can only lower a score. Model output is validated with Zod against JSON Schema-constrained structured outputs.
Model calls happen outside database transactions.

**ADR-4 — Every AI call is auditable.** Each call writes an append-only `ai_runs` row with task, prompt id and version,
provider, model, token counts, latency, status, input and output. Asset versions and diagnosis turns link to their run.

**ADR-5 — Genomes are content-addressed and immutable.** Snapshots are stored by the sha256 of canonical JSON. Commits
form a DAG and branches are refs. Merges are three-way at field level, with explicit conflict types (field,
delete/modify, cycle, …), and conflicts are resolved by syncing the branch with chosen resolutions. `main` is protected,
merges need a second designer, and branch moves use optimistic concurrency (`expected_head`).

**ADR-6 — Traceability is a database constraint.** A deferred constraint trigger rejects any learning object without a
genome-node link at commit time. Pathways record the exact genome commit they were built from. Publications are
immutable snapshots.

**ADR-7 — The server builds the learning records.** The player sends only events such as "answered item X with option 2".
The API scores the answer, builds the xAPI 1.0.3 statement, validates it and stores it. The actor is an opaque account,
never an email. Completion scores count **first attempts**, because later attempts follow feedback. The SCORM runtime
writes only `textContent`, never HTML.

**ADR-8 — NestJS without decorator metadata.** The code runs on `tsx`/esbuild, which doesn't emit
`design:paramtypes`. Constructor injection therefore uses explicit `@Inject(Token)`, and request bodies are validated
with Zod rather than class-validator. There is no build step in development, and validation is shared with the packages.

**ADR-9 — The web app never holds the token.** Login sets an httpOnly, SameSite=Lax cookie, and a Next route handler
proxies `/api/proxy/*` to the API with the bearer token. The UI reads permissions from `/auth/me` to decide what to show.
The API enforces them regardless.

**ADR-10 — Honest defaults.** The offline AI mode, fictional data and stubs are labelled in the UI. Genome decay
half-lives default to `decay_source: "default_heuristic"` and are shown as such. Learning-science claims appear only with
a citation.

### Security and privacy, briefly
- bcrypt password hashes, with equalised timing for unknown tenants.
- JWT roles are snapshotted at login (8-hour cookie).
- Separation of duties on every approval.
- Append-only audit log.
- GDPR erasure: personal fields are overwritten, and learning records stay under an opaque id.
- Full JSON export of the tenant's data.
- `X-Frame-Options: DENY` and `nosniff` on the web app.

**Platform tenants:** `POST /platform/tenants` needs a `super_admin` user, and the seed creates none. Grant the role
with the owner database role when you need one.

## What is stubbed

These features are visibly marked in the code, in the UI ("Not yet built" panel and inline STUB banners) and in `GET /meta`:

| Feature | Phase | State in Phase 1 |
|---|---|---|
| SAML 2.0 SSO, SCIM | 2 | OIDC (code + PKCE) is implemented but has not been tested against a live identity provider here. Admins create users. |
| SCORM 2004, cmi5, LTI 1.3 | 2 | SCORM 1.2 and the hosted player work. |
| Real-time multiplayer editing | 2 | Optimistic concurrency prevents lost updates; there is no live presence. |
| Scenario simulator, spaced-repetition delivery | 2 | Review schedules are authored and scored (P9) but not delivered. |
| Cohorts, HRIS sync, A/B tests, Teams/Slack | 2 | — |
| Durable job queue (BullMQ/Redis) | 2 | Pathway generation runs in-process; a restart mid-generation marks nothing as failed. |
| Kirkpatrick L3–L4, ROI, KPI integrations, Impact Dashboard | 3 | Only the contract baseline is stored (`kpi_series`). Analytics label L1, L3 and L4 "not measured". |
| Predictive decay forecasts, auto-redesign loop | 3 | — |
| Semantic search | 3 | The `vector(1024)` column exists; no embedding provider is configured. |
| Benchmark Graph | 3 | Consent table only, default opted out. |
| Narration, avatars, localisation | 3 | — |
| Marketplace, public genome viewer, SDK, mobile | 4 | The genome JSON Schema is published (Apache-2.0). |
| Scenario simulations, job aids, coaching guides | 2+ | Phase 1 generates micro-lessons and assessments only. |
