import { Inject, Injectable } from "@nestjs/common";
import { and, eq, inArray, sql } from "drizzle-orm";
import { schema, type Tx } from "@prism/db";
import type { GenomeContent } from "@prism/genome-schema";
import { canonicalize, diffGenomes, isAncestor, mergeBase, mergeGenomes, snapshotHash, topoSort, type CommitLike, type MergeConflict } from "@prism/genome-vcs";
import type { RequestContext } from "../common/context";
import { badRequest, conflict, must } from "../common/errors";
import { TenantDb } from "../common/tenant-db";

export type Resolution = { stable_id?: string; field?: string; type: MergeConflict["type"]; choose: "ours" | "theirs" };

@Injectable()
export class GenomeService {
  constructor(@Inject(TenantDb) private tdb: TenantDb) {}

  async genome(tx: Tx, id: string) {
    const [g] = await tx.select().from(schema.genomes).where(eq(schema.genomes.id, id));
    return must(g, "genome");
  }

  async branch(tx: Tx, genomeId: string, name: string) {
    const [b] = await tx.select().from(schema.genomeBranches).where(and(eq(schema.genomeBranches.genomeId, genomeId), eq(schema.genomeBranches.name, name)));
    return must(b, `branch "${name}"`);
  }

  async commitContent(tx: Tx, commitId: string): Promise<{ commit: typeof schema.genomeCommits.$inferSelect; content: GenomeContent }> {
    const [c] = await tx.select().from(schema.genomeCommits).where(eq(schema.genomeCommits.id, commitId));
    const commit = must(c, "commit");
    const [s] = await tx.select().from(schema.genomeSnapshots).where(eq(schema.genomeSnapshots.hash, commit.snapshotHash));
    return { commit, content: must(s, "snapshot").content as GenomeContent };
  }

  /** Accepts a branch name or a commit id. */
  async resolveRef(tx: Tx, genomeId: string, ref: string): Promise<string> {
    if (/^[0-9a-f-]{36}$/i.test(ref)) return ref;
    return (await this.branch(tx, genomeId, ref)).headCommitId;
  }

  async history(tx: Tx, genomeId: string): Promise<Map<string, CommitLike>> {
    const rows = await tx.select({ id: schema.genomeCommits.id, parentIds: schema.genomeCommits.parentIds }).from(schema.genomeCommits).where(eq(schema.genomeCommits.genomeId, genomeId));
    return new Map(rows.map((r) => [r.id, r]));
  }

  /** Validates (schema + acyclic), stores the snapshot, writes the commit and registers new node ids. */
  async writeCommit(tx: Tx, ctx: RequestContext, genomeId: string, content: unknown, parents: string[], message: string, aiRunId?: string) {
    let canonical: GenomeContent;
    try {
      canonical = canonicalize(content as GenomeContent);
    } catch (e) {
      throw badRequest("genome content is invalid", (e as { issues?: unknown }).issues ?? String(e));
    }
    const topo = topoSort(canonical);
    if (!topo.ok) throw badRequest("genome contains a prerequisite cycle", { cycle: topo.cycle });
    const hash = snapshotHash(canonical);
    await tx.insert(schema.genomeSnapshots).values({ tenantId: ctx.tenantId, hash, content: canonical }).onConflictDoNothing();
    const [commit] = await tx.insert(schema.genomeCommits).values({ tenantId: ctx.tenantId, genomeId, snapshotHash: hash, parentIds: parents, authorId: ctx.userId, message, aiRunId }).returning();
    if (canonical.nodes.length) {
      await tx.insert(schema.genomeNodeRegistry)
        .values(canonical.nodes.map((n) => ({ tenantId: ctx.tenantId, genomeId, stableId: n.stable_id, firstCommitId: commit!.id })))
        .onConflictDoNothing();
    }
    return { commit: commit!, content: canonical };
  }

  async moveBranch(tx: Tx, branchId: string, from: string, to: string) {
    const r = await tx.update(schema.genomeBranches).set({ headCommitId: to }).where(and(eq(schema.genomeBranches.id, branchId), eq(schema.genomeBranches.headCommitId, from))).returning();
    if (!r.length) throw conflict("branch head moved — reload and retry");
  }

  /** Computes what merging `source` into `target` would do, without writing. */
  async previewMerge(tx: Tx, genomeId: string, source: string, target: string) {
    const s = await this.branch(tx, genomeId, source);
    const t = await this.branch(tx, genomeId, target);
    const hist = await this.history(tx, genomeId);
    const ours = await this.commitContent(tx, t.headCommitId);
    const theirs = await this.commitContent(tx, s.headCommitId);
    const diff = diffGenomes(ours.content, theirs.content);
    if (s.headCommitId === t.headCommitId || isAncestor(hist, s.headCommitId, t.headCommitId)) {
      return { kind: "up_to_date" as const, sourceHead: s.headCommitId, targetHead: t.headCommitId, diff, conflicts: [] as MergeConflict[] };
    }
    if (isAncestor(hist, t.headCommitId, s.headCommitId)) {
      return { kind: "fast_forward" as const, sourceHead: s.headCommitId, targetHead: t.headCommitId, diff, conflicts: [] as MergeConflict[] };
    }
    const baseId = mergeBase(hist, t.headCommitId, s.headCommitId);
    if (!baseId) throw conflict("branches have unrelated histories");
    const base = await this.commitContent(tx, baseId);
    const result = mergeGenomes(base.content, ours.content, theirs.content);
    return result.ok
      ? { kind: "three_way" as const, sourceHead: s.headCommitId, targetHead: t.headCommitId, baseId, diff: diffGenomes(ours.content, result.merged), merged: result.merged, conflicts: [] as MergeConflict[] }
      : { kind: "conflicted" as const, sourceHead: s.headCommitId, targetHead: t.headCommitId, baseId, diff, conflicts: result.conflicts, partial: result.partial };
  }

  /**
   * Brings `target` (usually main) into `source` with explicit conflict
   * resolutions, creating a merge commit on the source branch. Afterwards the
   * merge request into target is a fast-forward.
   */
  async syncBranch(tx: Tx, ctx: RequestContext, genomeId: string, source: string, target: string, resolutions: Resolution[]) {
    const s = await this.branch(tx, genomeId, source);
    if (s.isProtected) throw conflict("cannot sync into a protected branch");
    const t = await this.branch(tx, genomeId, target);
    const hist = await this.history(tx, genomeId);
    const baseId = must(mergeBase(hist, s.headCommitId, t.headCommitId), "merge base");
    const [base, mine, other] = await Promise.all([this.commitContent(tx, baseId), this.commitContent(tx, s.headCommitId), this.commitContent(tx, t.headCommitId)]);
    // On the source branch, "ours" = source, "theirs" = target.
    const r = mergeGenomes(base.content, mine.content, other.content);
    let content: GenomeContent;
    if (r.ok) content = r.merged;
    else {
      const unresolved = r.conflicts.filter((c) => c.type !== "cycle" && c.type !== "invalid" && !resolutions.some((x) => x.type === c.type && x.stable_id === ("stable_id" in c ? c.stable_id : undefined) && x.field === ("field" in c ? c.field : undefined)));
      if (unresolved.length || !r.partial || r.conflicts.some((c) => c.type === "cycle" || c.type === "invalid")) throw conflict("unresolved merge conflicts", { conflicts: r.conflicts });
      content = structuredClone(r.partial);
      const otherNodes = new Map(other.content.nodes.map((n) => [n.stable_id, n]));
      for (const res of resolutions) {
        if (res.type === "role" && res.choose === "theirs") content.role = other.content.role;
        if (res.type === "field" && res.choose === "theirs" && res.stable_id && res.field) {
          const n = content.nodes.find((x) => x.stable_id === res.stable_id);
          const o = otherNodes.get(res.stable_id);
          if (n && o) (n as Record<string, unknown>)[res.field] = (o as Record<string, unknown>)[res.field];
        }
        if (res.type === "delete_modify" && res.stable_id) {
          const conflictInfo = r.conflicts.find((c) => c.type === "delete_modify" && c.stable_id === res.stable_id) as Extract<MergeConflict, { type: "delete_modify" }>;
          const keep = (conflictInfo.deletedIn === "ours") === (res.choose === "theirs");
          if (!keep) {
            content.nodes = content.nodes.filter((x) => x.stable_id !== res.stable_id);
            content.edges = content.edges.filter((e) => e.from !== res.stable_id && e.to !== res.stable_id);
          }
        }
      }
    }
    const { commit } = await this.writeCommit(tx, ctx, genomeId, content, [s.headCommitId, t.headCommitId], `Merge ${target} into ${source}`);
    await this.moveBranch(tx, s.id, s.headCommitId, commit.id);
    return commit;
  }

  /** Performs an approved merge. Re-validates because heads may have moved since the request. */
  async performMerge(tx: Tx, ctx: RequestContext, genomeId: string, source: string, target: string) {
    const p = await this.previewMerge(tx, genomeId, source, target);
    const t = await this.branch(tx, genomeId, target);
    if (p.kind === "up_to_date") return { kind: p.kind, head: p.targetHead };
    if (p.kind === "conflicted") throw conflict("merge now has conflicts; sync the branch and request again", { conflicts: p.conflicts });
    if (p.kind === "fast_forward") {
      await this.moveBranch(tx, t.id, p.targetHead, p.sourceHead);
      return { kind: p.kind, head: p.sourceHead };
    }
    const { commit } = await this.writeCommit(tx, ctx, genomeId, p.merged, [p.targetHead, p.sourceHead], `Merge ${source} into ${target}`);
    await this.moveBranch(tx, t.id, p.targetHead, commit.id);
    return { kind: p.kind, head: commit.id };
  }

  /** Gap heatmap: how many learning objects cover each node of a branch head. */
  async coverage(tx: Tx, genomeId: string, branchName: string) {
    const b = await this.branch(tx, genomeId, branchName);
    const { content } = await this.commitContent(tx, b.headCommitId);
    const counts = await tx
      .select({ stableId: schema.loNodeLinks.stableId, n: sql<number>`count(*)::int` })
      .from(schema.loNodeLinks)
      .where(and(eq(schema.loNodeLinks.genomeId, genomeId), inArray(schema.loNodeLinks.stableId, content.nodes.map((n) => n.stable_id).concat(["__none__"]))))
      .groupBy(schema.loNodeLinks.stableId);
    const map = new Map(counts.map((c) => [c.stableId, c.n]));
    return content.nodes.map((n) => ({ stable_id: n.stable_id, title: n.title, critical: n.critical, assets: map.get(n.stable_id) ?? 0 }));
  }
}
