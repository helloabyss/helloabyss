/**
 * Competency Genome — open format, version 0.1.
 *
 * A genome is a directed graph of competencies for a role. Nodes are things a
 * performer must know or do; edges are prerequisite (or softer "related")
 * relationships. Every node carries the metadata PRISM's tooling needs:
 * Bloom level, difficulty and a forgetting-rate estimate.
 *
 * This package is deliberately dependency-light (Zod only) and Apache-2.0 so
 * other tools can read and write the format. See ../README.md.
 */
import { z } from "zod";

export const GENOME_FORMAT_VERSION = "0.1" as const;

/** Revised Bloom's taxonomy, cognitive process dimension (Anderson & Krathwohl, 2001). */
export const BLOOM_LEVELS = ["remember", "understand", "apply", "analyze", "evaluate", "create"] as const;
export const BloomLevel = z.enum(BLOOM_LEVELS);
export type BloomLevel = z.infer<typeof BloomLevel>;

export function bloomRank(level: BloomLevel): number {
  return BLOOM_LEVELS.indexOf(level) + 1;
}

export const NODE_KINDS = ["concept", "procedure", "decision", "soft_skill"] as const;
export const NodeKind = z.enum(NODE_KINDS);
export type NodeKind = z.infer<typeof NodeKind>;

/**
 * Where a decay estimate came from. `default_heuristic` values are starting
 * guesses, NOT measurements, and tools must label them as such. They are
 * replaced by `measured` values once retention data exists.
 */
export const DecaySource = z.enum(["default_heuristic", "measured", "expert_estimate"]);
export type DecaySource = z.infer<typeof DecaySource>;

/** stable_id: lowercase slug, survives renames, used for diff/merge identity. */
export const StableId = z
  .string()
  .min(1)
  .max(64)
  .regex(/^[a-z0-9][a-z0-9_-]*$/, "stable_id must be a lowercase slug");

export const GenomeNode = z.object({
  stable_id: StableId,
  kind: NodeKind,
  title: z.string().min(2).max(160),
  description: z.string().max(2000).default(""),
  bloom_level: BloomLevel,
  /** 0 (trivial) … 1 (expert-only). */
  difficulty: z.number().min(0).max(1),
  /** Days until recall probability halves without reinforcement. */
  decay_half_life_days: z.number().positive().max(3650),
  decay_source: DecaySource.default("default_heuristic"),
  /** Marks a safety- or compliance-critical competency. */
  critical: z.boolean().default(false),
  tags: z.array(z.string().max(40)).max(20).default([]),
});
export type GenomeNode = z.infer<typeof GenomeNode>;
export type GenomeNodeInput = z.input<typeof GenomeNode>;

export const EdgeKind = z.enum(["prerequisite", "related"]);
export type EdgeKind = z.infer<typeof EdgeKind>;

export const GenomeEdge = z.object({
  from: StableId,
  to: StableId,
  kind: EdgeKind.default("prerequisite"),
});
export type GenomeEdge = z.infer<typeof GenomeEdge>;

/** The content of one genome version — what gets hashed and committed. */
export const GenomeContent = z
  .object({
    format_version: z.literal(GENOME_FORMAT_VERSION).default(GENOME_FORMAT_VERSION),
    role: z.string().min(2).max(160),
    nodes: z.array(GenomeNode).max(2000),
    edges: z.array(GenomeEdge).max(10000),
  })
  .superRefine((g, ctx) => {
    const ids = new Set<string>();
    for (const n of g.nodes) {
      if (ids.has(n.stable_id)) {
        ctx.addIssue({ code: "custom", message: `duplicate node stable_id "${n.stable_id}"` });
      }
      ids.add(n.stable_id);
    }
    for (const e of g.edges) {
      if (!ids.has(e.from) || !ids.has(e.to)) {
        ctx.addIssue({ code: "custom", message: `edge ${e.from}→${e.to} references a missing node` });
      }
      if (e.from === e.to) {
        ctx.addIssue({ code: "custom", message: `self-loop on "${e.from}"` });
      }
    }
  });
export type GenomeContent = z.infer<typeof GenomeContent>;
export type GenomeContentInput = z.input<typeof GenomeContent>;

/** Portable file wrapper for exchanging genomes between tools (.genome.json). */
export const GenomeDocument = z.object({
  $schema: z.string().optional(),
  format: z.literal("competency-genome"),
  format_version: z.literal(GENOME_FORMAT_VERSION),
  title: z.string(),
  content: GenomeContent,
  provenance: z
    .object({
      tool: z.string(),
      exported_at: z.string(),
      commit: z.string().optional(),
    })
    .optional(),
});
export type GenomeDocument = z.infer<typeof GenomeDocument>;

export function parseGenome(input: unknown): GenomeContent {
  return GenomeContent.parse(input);
}

export function genomeJsonSchema(): unknown {
  return z.toJSONSchema(GenomeDocument, { io: "input" });
}
