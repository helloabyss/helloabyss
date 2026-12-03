# Why PRISM wins — the moats, and the code behind each one

Other tools author *content*. PRISM authors *outcomes*: nothing can be built that doesn't trace back to a signed
business KPI, and the system will say when training is the wrong answer. Each moat below maps to code you can read.
**Built** = working in Phase 1. **Foundation** = the schema, interfaces and guarantees are in place, and the feature itself is
on the roadmap.

| Moat | Status | Where it lives |
|---|---|---|
| **Honesty Engine** (trust) | **Built** | `packages/ai/src/diagnosis.ts` · `apps/api/src/modules/contracts.controller.ts` |
| **Pedagogy Engine** (IP) | **Built** (v1, 10 rules) | `packages/pedagogy-engine/` |
| **Competency Genome format** (ecosystem) | **Built** (format + Git-style versioning); free public viewer Phase 4 | `packages/genome-schema/` · `packages/genome-vcs/` |
| **Switching costs** (workflow memory) | **Built** (history is captured); KPI history Phase 3 | `genome_commits`, `audit_log`, `ai_runs`, `xapi_statements`, `GET /admin/export` |
| **Benchmark Graph** (data) | **Foundation** — consent table only, default opted-out | `benchmark_consents` in `packages/db/src/schema.ts` |

## 1. Honesty Engine — the platform that tells you *not* to build training
- The diagnosis interview uses a question bank organised around Gilbert's Behavior Engineering Model, with each question in the style of Mager & Pipe (`QUESTION_BANK`). The AI only **scores** answers into six cells.
- A **fixed, readable rule** makes the decision (`decide()`): training is the fix only if the knowledge cell is at least 0.5 and within 0.1 of the strongest cell. Otherwise the result names the real cause and the non-training remedy (`NON_TRAINING_REMEDIES`). A model can't argue its way into selling a course.
- The API enforces the result. `POST /contracts/:id/propose` refuses a contract whose diagnosis says no training (409), and `close-not-training` records the alternative.
- Demo: the "late proof-of-delivery uploads" contract closes as *not training* (the cause is scanner signal). The safety contract comes out as *mixed*: training plus fixes to cameras, feedback and incentives.
- Tests: `packages/ai/test/ai.test.ts`, plus `apps/api/test/api.test.ts` → *Honesty Engine routing*.

## 2. Pedagogy Engine — learning science as automated quality gates
- It is a **separate package with no database or framework dependencies**. It is marked `UNLICENSED` so it can be licensed separately (`packages/pedagogy-engine/package.json`).
- Ten named rules (P1–P10) live in `src/rules.ts`. Each carries its principle, primary citations (Mager; Biggs; Anderson & Krathwohl; Sweller; Mayer; Roediger & Karpicke; Renkl & Atkinson; Hattie & Timperley; Shute; Haladyna et al.; Cepeda et al.; Kincaid et al.) and the plain-language explanation designers see in the app.
- The **score → auto-revise loop** (`packages/ai/src/service.ts` `scoreAndRevise`, `autofix.ts`) runs at most two rounds. Every round is stored in `pedagogy_reports` with the engine version. Optional AI judges can only **lower** a score, never raise it (`scoreAssetWithJudges`).
- Tests: `packages/pedagogy-engine/test/engine.test.ts` (rule maths, readability, thresholds).

## 3. Competency Genome — an open format, with paid tooling around it
- The format is an Apache-2.0 schema package: `packages/genome-schema/`, with `LICENSE`, a README spec and a JSON Schema emitter (`pnpm --filter @prism/genome-schema json-schema`). Anyone can read or write genomes.
- PRISM's own value is in the tooling: `packages/genome-vcs/` provides content-addressed snapshots, a commit DAG, diff, three-way field-level merge with conflict types, cycle detection and merge-base. The API adds protected `main`, merge requests, separation of duties and optimistic concurrency.
- Every learning object is tied to genome nodes, and the **database enforces it** with a deferred constraint trigger in `0001_rls.sql`. That makes the gap heatmap exact rather than estimated.
- Tests: `packages/genome-vcs/test/vcs.test.ts`.

## 4. Switching costs — the institution remembers what worked and why
- Every contract, diagnosis transcript, genome commit, asset version, pedagogy report, approval, xAPI statement and AI call (with prompt and model version) is kept, and the audit and AI logs are append-only.
- Trust cuts the other way too: `GET /admin/export` hands the customer **all** of their data as JSON. What can't be exported is the cross-tenant benchmark intelligence (moat 5) and PRISM's tooling.

## 5. Benchmark Graph — compounding data, with consent first
- Phase 1 builds only the consent architecture: `benchmark_consents`, one row per tenant, created as **opted out**. No data leaves a tenant, and RLS makes cross-tenant reads impossible for the app role.
- The anonymisation and aggregation pipeline is Phase 3. It is listed as a stub in `GET /meta` and in the app's "Not yet built" panel, and it is not claimed anywhere as working.

---
*Every learning-science claim in the product cites its source in code (`rules.ts`) and in the UI. Nothing is presented as
measured when it is a default: genome decay half-lives carry `decay_source: "default_heuristic"` until a measured or
expert value replaces them.*
