import type { GenomeContent } from "@prism/genome-schema";

export type TopoResult = { ok: true; order: string[] } | { ok: false; cycle: string[] };

/**
 * Kahn's algorithm over prerequisite edges. On success returns a learning
 * order (prerequisites first, ties broken alphabetically for determinism).
 * On failure returns the node ids that sit on or behind a cycle.
 */
export function topoSort(g: Pick<GenomeContent, "nodes" | "edges">): TopoResult {
  const indeg = new Map<string, number>();
  const out = new Map<string, string[]>();
  for (const n of g.nodes) {
    indeg.set(n.stable_id, 0);
    out.set(n.stable_id, []);
  }
  for (const e of g.edges) {
    if (e.kind !== "prerequisite") continue;
    if (!indeg.has(e.from) || !indeg.has(e.to)) continue;
    out.get(e.from)!.push(e.to);
    indeg.set(e.to, indeg.get(e.to)! + 1);
  }
  const ready = [...indeg].filter(([, d]) => d === 0).map(([id]) => id).sort();
  const order: string[] = [];
  while (ready.length) {
    const id = ready.shift()!;
    order.push(id);
    for (const nxt of out.get(id)!) {
      const d = indeg.get(nxt)! - 1;
      indeg.set(nxt, d);
      if (d === 0) {
        ready.push(nxt);
        ready.sort();
      }
    }
  }
  if (order.length === g.nodes.length) return { ok: true, order };
  const cycle = [...indeg].filter(([, d]) => d > 0).map(([id]) => id).sort();
  return { ok: false, cycle };
}
