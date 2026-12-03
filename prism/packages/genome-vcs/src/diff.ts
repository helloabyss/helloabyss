import type { GenomeContent, GenomeEdge, GenomeNode } from "@prism/genome-schema";
import { canonicalize, edgeKey } from "./canonical";

export interface FieldChange {
  field: keyof GenomeNode;
  before: unknown;
  after: unknown;
}

export interface GenomeDiff {
  role?: { before: string; after: string };
  nodesAdded: GenomeNode[];
  nodesRemoved: GenomeNode[];
  nodesModified: { stable_id: string; changes: FieldChange[] }[];
  edgesAdded: GenomeEdge[];
  edgesRemoved: GenomeEdge[];
  isEmpty: boolean;
}

const NODE_FIELDS: (keyof GenomeNode)[] = [
  "kind", "title", "description", "bloom_level", "difficulty",
  "decay_half_life_days", "decay_source", "critical", "tags",
];

export const sameValue = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

export function nodeChanges(a: GenomeNode, b: GenomeNode): FieldChange[] {
  return NODE_FIELDS.filter((f) => !sameValue(a[f], b[f])).map((f) => ({ field: f, before: a[f], after: b[f] }));
}

export function diffGenomes(beforeIn: GenomeContent, afterIn: GenomeContent): GenomeDiff {
  const before = canonicalize(beforeIn);
  const after = canonicalize(afterIn);
  const bNodes = new Map(before.nodes.map((n) => [n.stable_id, n]));
  const aNodes = new Map(after.nodes.map((n) => [n.stable_id, n]));

  const nodesAdded = after.nodes.filter((n) => !bNodes.has(n.stable_id));
  const nodesRemoved = before.nodes.filter((n) => !aNodes.has(n.stable_id));
  const nodesModified = after.nodes
    .filter((n) => bNodes.has(n.stable_id))
    .map((n) => ({ stable_id: n.stable_id, changes: nodeChanges(bNodes.get(n.stable_id)!, n) }))
    .filter((m) => m.changes.length > 0);

  const bEdges = new Set(before.edges.map(edgeKey));
  const aEdges = new Set(after.edges.map(edgeKey));
  const edgesAdded = after.edges.filter((e) => !bEdges.has(edgeKey(e)));
  const edgesRemoved = before.edges.filter((e) => !aEdges.has(edgeKey(e)));

  const role = before.role !== after.role ? { before: before.role, after: after.role } : undefined;
  const isEmpty =
    !role && !nodesAdded.length && !nodesRemoved.length && !nodesModified.length && !edgesAdded.length && !edgesRemoved.length;
  return { role, nodesAdded, nodesRemoved, nodesModified, edgesAdded, edgesRemoved, isEmpty };
}
