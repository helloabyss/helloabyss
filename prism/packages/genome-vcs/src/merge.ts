import { GenomeContent, type GenomeEdge, type GenomeNode } from "@prism/genome-schema";
import { canonicalize, edgeKey } from "./canonical";
import { sameValue } from "./diff";
import { topoSort } from "./graph";

export type MergeConflict =
  | { type: "field"; stable_id: string; field: string; base: unknown; ours: unknown; theirs: unknown }
  | { type: "delete_modify"; stable_id: string; deletedIn: "ours" | "theirs" }
  | { type: "role"; base: string; ours: string; theirs: string }
  | { type: "cycle"; nodes: string[] }
  | { type: "invalid"; message: string };

export type MergeResult =
  | { ok: true; merged: GenomeContent }
  | { ok: false; conflicts: MergeConflict[]; partial: GenomeContent | null };

function mergeNode(
  id: string,
  base: GenomeNode | undefined,
  ours: GenomeNode,
  theirs: GenomeNode,
  conflicts: MergeConflict[],
): GenomeNode {
  const out: Record<string, unknown> = {};
  const keys = new Set([...Object.keys(ours), ...Object.keys(theirs)]);
  for (const k of keys) {
    if (k === "stable_id") continue;
    const b = base ? (base as Record<string, unknown>)[k] : undefined;
    const o = (ours as Record<string, unknown>)[k];
    const t = (theirs as Record<string, unknown>)[k];
    if (sameValue(o, t)) out[k] = o;
    else if (base && sameValue(o, b)) out[k] = t;
    else if (base && sameValue(t, b)) out[k] = o;
    else {
      conflicts.push({ type: "field", stable_id: id, field: k, base: b, ours: o, theirs: t });
      out[k] = o; // provisional; caller must resolve
    }
  }
  return { ...(out as Omit<GenomeNode, "stable_id">), stable_id: id } as GenomeNode;
}

/**
 * Three-way merge of genome snapshots. `base` is the merge base (nearest
 * common ancestor commit). Field-level merge for nodes; set-based for edges.
 * The result must also be a valid DAG — a merge that introduces a
 * prerequisite cycle is reported as a conflict, never silently accepted.
 */
export function mergeGenomes(baseIn: GenomeContent, oursIn: GenomeContent, theirsIn: GenomeContent): MergeResult {
  const base = canonicalize(baseIn);
  const ours = canonicalize(oursIn);
  const theirs = canonicalize(theirsIn);
  const conflicts: MergeConflict[] = [];

  let role = ours.role;
  if (ours.role !== theirs.role) {
    if (ours.role === base.role) role = theirs.role;
    else if (theirs.role !== base.role) conflicts.push({ type: "role", base: base.role, ours: ours.role, theirs: theirs.role });
  }

  const B = new Map(base.nodes.map((n) => [n.stable_id, n]));
  const O = new Map(ours.nodes.map((n) => [n.stable_id, n]));
  const T = new Map(theirs.nodes.map((n) => [n.stable_id, n]));
  const ids = [...new Set([...B.keys(), ...O.keys(), ...T.keys()])].sort();

  const nodes: GenomeNode[] = [];
  for (const id of ids) {
    const b = B.get(id), o = O.get(id), t = T.get(id);
    if (o && t) nodes.push(mergeNode(id, b, o, t, conflicts));
    else if (o && !t) {
      if (!b) nodes.push(o); // added in ours
      else if (!sameValue(o, b)) {
        conflicts.push({ type: "delete_modify", stable_id: id, deletedIn: "theirs" });
        nodes.push(o);
      } // else: deleted in theirs, unchanged in ours → delete
    } else if (t && !o) {
      if (!b) nodes.push(t);
      else if (!sameValue(t, b)) {
        conflicts.push({ type: "delete_modify", stable_id: id, deletedIn: "ours" });
        nodes.push(t);
      }
    }
    // absent in both ours and theirs → deleted (or never existed)
  }

  const keyed = (es: GenomeEdge[]) => new Map(es.map((e) => [edgeKey(e), e]));
  const bE = keyed(base.edges), oE = keyed(ours.edges), tE = keyed(theirs.edges);
  const nodeIds = new Set(nodes.map((n) => n.stable_id));
  const edges: GenomeEdge[] = [];
  for (const [k, e] of new Map([...oE, ...tE])) {
    const inO = oE.has(k), inT = tE.has(k), inB = bE.has(k);
    const keep = (inO && inT) || (inO && !inB) || (inT && !inB);
    if (keep && nodeIds.has(e.from) && nodeIds.has(e.to)) edges.push(e);
  }

  const candidate = { format_version: base.format_version, role, nodes, edges };
  const parsed = GenomeContent.safeParse(candidate);
  if (!parsed.success) {
    conflicts.push({ type: "invalid", message: parsed.error.issues.map((i) => i.message).join("; ") });
    return { ok: false, conflicts, partial: null };
  }
  const topo = topoSort(parsed.data);
  if (!topo.ok) conflicts.push({ type: "cycle", nodes: topo.cycle });

  return conflicts.length
    ? { ok: false, conflicts, partial: canonicalize(parsed.data) }
    : { ok: true, merged: canonicalize(parsed.data) };
}
