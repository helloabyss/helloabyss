import { describe, expect, it } from "vitest";
import type { GenomeContentInput } from "@prism/genome-schema";
import { canonicalize, diffGenomes, isAncestor, mergeBase, mergeGenomes, snapshotHash, topoSort } from "../src";

const node = (id: string, extra: Record<string, unknown> = {}) => ({
  stable_id: id,
  kind: "procedure" as const,
  title: `Node ${id}`,
  bloom_level: "apply" as const,
  difficulty: 0.5,
  decay_half_life_days: 30,
  ...extra,
});

const base: GenomeContentInput = {
  role: "Delivery driver",
  nodes: [node("a"), node("b"), node("c")],
  edges: [
    { from: "a", to: "b", kind: "prerequisite" },
    { from: "b", to: "c", kind: "prerequisite" },
  ],
};
const c = (g: GenomeContentInput) => canonicalize(g);

describe("snapshot hashing", () => {
  it("is independent of node/edge order and key order", () => {
    const shuffled: GenomeContentInput = {
      edges: [...base.edges].reverse(),
      nodes: [...base.nodes].reverse().map((n) => Object.fromEntries(Object.entries(n).reverse()) as typeof n),
      role: "Delivery driver",
    };
    expect(snapshotHash(shuffled)).toBe(snapshotHash(base));
  });
  it("changes when any field changes", () => {
    const changed = { ...base, nodes: [node("a", { difficulty: 0.51 }), node("b"), node("c")] };
    expect(snapshotHash(changed)).not.toBe(snapshotHash(base));
  });
  it("rejects edges to missing nodes", () => {
    expect(() => canonicalize({ ...base, edges: [{ from: "a", to: "zzz", kind: "prerequisite" }] })).toThrow();
  });
});

describe("topoSort / cycle detection", () => {
  it("orders prerequisites first", () => {
    const r = topoSort(c(base));
    expect(r).toEqual({ ok: true, order: ["a", "b", "c"] });
  });
  it("reports cycles", () => {
    const r = topoSort(c({ ...base, edges: [...base.edges, { from: "c", to: "a", kind: "prerequisite" }] }));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.cycle).toEqual(["a", "b", "c"]);
  });
  it("ignores 'related' edges for ordering", () => {
    const r = topoSort(c({ ...base, edges: [...base.edges, { from: "c", to: "a", kind: "related" }] }));
    expect(r.ok).toBe(true);
  });
});

describe("diff", () => {
  it("reports node and edge additions, removals and field changes", () => {
    const after = c({
      role: "Delivery driver",
      nodes: [node("a", { title: "Renamed" }), node("b"), node("d")],
      edges: [{ from: "a", to: "b", kind: "prerequisite" }, { from: "b", to: "d", kind: "prerequisite" }],
    });
    const d = diffGenomes(c(base), after);
    expect(d.nodesAdded.map((n) => n.stable_id)).toEqual(["d"]);
    expect(d.nodesRemoved.map((n) => n.stable_id)).toEqual(["c"]);
    expect(d.nodesModified).toEqual([{ stable_id: "a", changes: [{ field: "title", before: "Node a", after: "Renamed" }] }]);
    expect(d.edgesAdded).toEqual([{ from: "b", to: "d", kind: "prerequisite" }]);
    expect(d.edgesRemoved).toEqual([{ from: "b", to: "c", kind: "prerequisite" }]);
    expect(d.isEmpty).toBe(false);
  });
  it("is empty for identical genomes", () => {
    expect(diffGenomes(c(base), c(base)).isEmpty).toBe(true);
  });
});

describe("three-way merge", () => {
  it("combines non-overlapping changes", () => {
    const ours = c({ ...base, nodes: [node("a", { title: "Ours" }), node("b"), node("c")] });
    const theirs = c({ ...base, nodes: [node("a"), node("b", { difficulty: 0.9 }), node("c"), node("d")] });
    const r = mergeGenomes(c(base), ours, theirs);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    const byId = new Map(r.merged.nodes.map((n) => [n.stable_id, n]));
    expect(byId.get("a")!.title).toBe("Ours");
    expect(byId.get("b")!.difficulty).toBe(0.9);
    expect(byId.has("d")).toBe(true);
  });
  it("same change on both sides is not a conflict", () => {
    const both = c({ ...base, nodes: [node("a", { title: "Same edit" }), node("b"), node("c")] });
    expect(mergeGenomes(c(base), both, both).ok).toBe(true);
  });
  it("conflicting edits to the same field conflict", () => {
    const ours = c({ ...base, nodes: [node("a", { title: "Ours" }), node("b"), node("c")] });
    const theirs = c({ ...base, nodes: [node("a", { title: "Theirs" }), node("b"), node("c")] });
    const r = mergeGenomes(c(base), ours, theirs);
    expect(r.ok).toBe(false);
    if (r.ok) return;
    expect(r.conflicts).toEqual([
      { type: "field", stable_id: "a", field: "title", base: "Node a", ours: "Ours", theirs: "Theirs" },
    ]);
  });
  it("delete vs modify conflicts", () => {
    const ours = c({ ...base, nodes: [node("a"), node("b")], edges: [base.edges[0]!] });
    const theirs = c({ ...base, nodes: [node("a"), node("b"), node("c", { difficulty: 0.1 })] });
    const r = mergeGenomes(c(base), ours, theirs);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.conflicts[0]).toEqual({ type: "delete_modify", stable_id: "c", deletedIn: "ours" });
  });
  it("clean delete on one side removes node and its edges", () => {
    const ours = c({ ...base, nodes: [node("a"), node("b")], edges: [base.edges[0]!] });
    const r = mergeGenomes(c(base), ours, c(base));
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.merged.nodes.map((n) => n.stable_id)).toEqual(["a", "b"]);
      expect(r.merged.edges).toHaveLength(1);
    }
  });
  it("edge removed on one side stays removed", () => {
    const theirs = c({ ...base, edges: [base.edges[0]!] });
    const r = mergeGenomes(c(base), c(base), theirs);
    expect(r.ok && r.merged.edges.length).toBe(1);
  });
  it("a merge that creates a prerequisite cycle is a conflict", () => {
    const ours = c({ ...base, edges: [...base.edges, { from: "c", to: "a", kind: "prerequisite" }] });
    // theirs adds nothing; but each side alone is acyclic? ours alone has a cycle; use two edges instead:
    const b2 = c({ ...base, edges: [base.edges[0]!] }); // a→b
    const o2 = c({ ...base, edges: [base.edges[0]!, { from: "b", to: "c", kind: "prerequisite" }] }); // a→b→c
    const t2 = c({ ...base, edges: [base.edges[0]!, { from: "c", to: "a", kind: "prerequisite" }] }); // c→a→b
    expect(topoSort(o2).ok && topoSort(t2).ok).toBe(true);
    const r = mergeGenomes(b2, o2, t2);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.conflicts.some((x) => x.type === "cycle")).toBe(true);
    expect(topoSort(ours).ok).toBe(false);
  });
});

describe("commit history", () => {
  const commits = new Map(
    [
      { id: "c1", parentIds: [] },
      { id: "c2", parentIds: ["c1"] },
      { id: "c3", parentIds: ["c2"] }, // main
      { id: "f1", parentIds: ["c2"] }, // feature branched at c2
      { id: "f2", parentIds: ["f1"] },
    ].map((x) => [x.id, x]),
  );
  it("finds the nearest common ancestor", () => {
    expect(mergeBase(commits, "c3", "f2")).toBe("c2");
  });
  it("detects fast-forward eligibility", () => {
    expect(isAncestor(commits, "c2", "f2")).toBe(true);
    expect(isAncestor(commits, "c3", "f2")).toBe(false);
  });
});
