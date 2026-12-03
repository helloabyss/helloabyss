import { createHash } from "node:crypto";
import { GenomeContent, type GenomeContentInput, type GenomeEdge, type GenomeNode } from "@prism/genome-schema";

export const edgeKey = (e: Pick<GenomeEdge, "from" | "to" | "kind">) => `${e.from}|${e.to}|${e.kind}`;

/** Deterministic JSON: object keys sorted, nodes sorted by stable_id, edges by key. */
function stableStringify(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(",")}]`;
  if (value && typeof value === "object") {
    const entries = Object.entries(value as Record<string, unknown>)
      .filter(([, v]) => v !== undefined)
      .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
    return `{${entries.map(([k, v]) => `${JSON.stringify(k)}:${stableStringify(v)}`).join(",")}}`;
  }
  return JSON.stringify(value);
}

/** Validates, applies defaults, and sorts — two equal genomes always canonicalize identically. */
export function canonicalize(input: GenomeContentInput): GenomeContent {
  const g = GenomeContent.parse(input);
  const nodes: GenomeNode[] = [...g.nodes]
    .map((n) => ({ ...n, tags: [...n.tags].sort() }))
    .sort((a, b) => (a.stable_id < b.stable_id ? -1 : a.stable_id > b.stable_id ? 1 : 0));
  const edges: GenomeEdge[] = [...g.edges].sort((a, b) => (edgeKey(a) < edgeKey(b) ? -1 : 1));
  return { ...g, nodes, edges };
}

export function canonicalJson(input: GenomeContentInput): string {
  return stableStringify(canonicalize(input));
}

/** Content address of a genome snapshot (sha256 of canonical JSON, hex). */
export function snapshotHash(input: GenomeContentInput): string {
  return createHash("sha256").update(canonicalJson(input)).digest("hex");
}
