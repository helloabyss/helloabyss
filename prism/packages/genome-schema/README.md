# Competency Genome format v0.1 (open standard)

A Competency Genome is a JSON graph describing what a role must know and do.

- **Nodes** — `concept | procedure | decision | soft_skill`, each with a revised-Bloom
  level, a 0–1 difficulty, and a forgetting half-life in days.
- **Edges** — `prerequisite` (A must be learned before B) or `related`.
- **Decay values are labelled by source.** `default_heuristic` is a starting guess and
  must be shown to users as an estimate; `measured` comes from retention data.

Files use the `.genome.json` extension and the `GenomeDocument` wrapper. The JSON Schema
is generated from the Zod source: `pnpm --filter @prism/genome-schema json-schema`.

Licence: Apache-2.0. This package is the open part of PRISM; the authoring, versioning,
prediction and benchmark tooling is not.
