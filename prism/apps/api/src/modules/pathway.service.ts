import { Inject, Injectable, Logger } from "@nestjs/common";
import { and, asc, eq } from "drizzle-orm";
import { schema, type Tx } from "@prism/db";
import type { GenomeContent } from "@prism/genome-schema";
import { topoSort } from "@prism/genome-vcs";
import { DEFAULT_HOUSE_STYLE, LearningAsset, type HouseStyle, type NodeInfo, type PedagogyReport } from "@prism/pedagogy-engine";
import type { AiService, NodeBrief } from "@prism/ai";
import type { RequestContext } from "../common/context";
import { TenantDb } from "../common/tenant-db";
import { renderProblem } from "./contracts.controller";

export function nodeInfoMap(content: GenomeContent): Record<string, NodeInfo> {
  return Object.fromEntries(content.nodes.map((n) => [n.stable_id, { kind: n.kind, bloom_level: n.bloom_level, decay_half_life_days: n.decay_half_life_days, title: n.title }]));
}

export async function houseStyle(tx: Tx): Promise<HouseStyle> {
  const [t] = await tx.select({ settings: schema.tenants.settings }).from(schema.tenants);
  return { ...DEFAULT_HOUSE_STYLE, ...((t?.settings as { house_style?: Partial<HouseStyle> })?.house_style ?? {}) };
}

/**
 * Pathway generation. Runs in-process in the background and records progress
 * on the pathway row (status `generating:<done>/<total>`). STUB NOTE: a
 * durable queue (BullMQ + Redis) replaces this for multi-instance deployments.
 */
@Injectable()
export class PathwayService {
  private log = new Logger("PathwayService");
  constructor(@Inject(TenantDb) private tdb: TenantDb) {}

  /** Stores a new version of a learning object with its pedagogy report(s). */
  async storeVersion(tx: Tx, ctx: Pick<RequestContext, "tenantId" | "userId">, loId: string, version: number, content: LearningAsset, source: string, reports: { report: PedagogyReport; applied: string[]; round: number }[], aiRunId?: string) {
    const [v] = await tx.insert(schema.loVersions).values({ tenantId: ctx.tenantId, loId, version, content, source, aiRunId, createdBy: ctx.userId }).returning();
    for (const r of reports) {
      await tx.insert(schema.pedagogyReports).values({ tenantId: ctx.tenantId, loVersionId: v!.id, engineVersion: r.report.engine_version, overallScore: r.report.overall_score, passed: r.report.passed, results: r.report.results, revisionRound: r.round, appliedFixes: r.applied });
    }
    const final = reports[reports.length - 1]!.report;
    await tx.update(schema.learningObjects).set({ currentVersion: version, status: final.passed ? "draft" : "needs_review" }).where(eq(schema.learningObjects.id, loId));
    return v!;
  }

  /** Generate → score → auto-revise, then persist as v1 (with the pre-revision report kept for transparency). */
  async buildAsset(ai: AiService, asset: LearningAsset, nodes: Record<string, NodeInfo>, style: HouseStyle) {
    const r = await ai.scoreAndRevise(asset, { nodes, style, maxRounds: 2 });
    const reports = [...r.history.map((h, i) => ({ report: h.report, applied: h.applied, round: i })), { report: r.report, applied: [] as string[], round: r.rounds }];
    return { asset: r.asset, reports };
  }

  async generate(ctx: RequestContext, pathwayId: string) {
    const ai = this.tdb.ai(ctx);
    const setStatus = (status: string) => this.tdb.run(ctx, (tx) => tx.update(schema.pathways).set({ status }).where(eq(schema.pathways.id, pathwayId)));
    try {
      const { content, contract, behaviors, style, genomeId } = await this.tdb.run(ctx, async (tx) => {
        const [p] = await tx.select().from(schema.pathways).where(eq(schema.pathways.id, pathwayId));
        const [commit] = await tx.select().from(schema.genomeCommits).where(eq(schema.genomeCommits.id, p!.builtFromCommitId));
        const [snap] = await tx.select().from(schema.genomeSnapshots).where(eq(schema.genomeSnapshots.hash, commit!.snapshotHash));
        const [contract] = await tx.select().from(schema.outcomeContracts).where(eq(schema.outcomeContracts.id, p!.contractId));
        const behaviors = (await tx.select().from(schema.targetBehaviors).where(eq(schema.targetBehaviors.contractId, p!.contractId)).orderBy(asc(schema.targetBehaviors.position))).map((b) => b.description);
        return { content: snap!.content as GenomeContent, contract: contract!, behaviors, style: await houseStyle(tx), genomeId: p!.genomeId };
      });
      const topo = topoSort(content);
      if (!topo.ok) throw new Error("genome has a cycle");
      const nodes = nodeInfoMap(content);
      const byId = new Map(content.nodes.map((n) => [n.stable_id, n]));
      const problem = renderProblem(contract, behaviors);
      const total = topo.order.length + 1;
      let position = 0;

      for (const id of topo.order) {
        const n = byId.get(id)!;
        const brief: NodeBrief = { stable_id: n.stable_id, kind: n.kind, title: n.title, description: n.description, bloom_level: n.bloom_level, decay_half_life_days: n.decay_half_life_days };
        const neighbours = content.edges.filter((e) => e.to === id || e.from === id).map((e) => byId.get(e.to === id ? e.from : e.to)!.title);
        const gen = await ai.generateLesson(brief, { contract: problem, neighbours, style });
        const built = await this.buildAsset(ai, gen.data, nodes, style);
        await this.tdb.run(ctx, async (tx) => {
          const [lo] = await tx.insert(schema.learningObjects).values({ tenantId: ctx.tenantId, pathwayId, kind: "micro_lesson", title: built.asset.title, position: position++ }).returning();
          await tx.insert(schema.loNodeLinks).values(built.asset.node_ids.map((s) => ({ tenantId: ctx.tenantId, loId: lo!.id, genomeId, stableId: s })));
          await this.storeVersion(tx, ctx, lo!.id, 1, built.asset, "generated", built.reports, gen.runId);
          await tx.update(schema.pathways).set({ status: `generating:${position}/${total}` }).where(eq(schema.pathways.id, pathwayId));
        });
      }

      const assessNodes = content.nodes.filter((n) => n.critical || n.kind !== "concept").slice(0, 12);
      const briefs: NodeBrief[] = (assessNodes.length ? assessNodes : content.nodes.slice(0, 12)).map((n) => ({ stable_id: n.stable_id, kind: n.kind, title: n.title, description: n.description, bloom_level: n.bloom_level, decay_half_life_days: n.decay_half_life_days }));
      const gen = await ai.generateAssessment(`${contract.title}: final check`, briefs, { contract: problem, style });
      const built = await this.buildAsset(ai, gen.data, nodes, style);
      await this.tdb.run(ctx, async (tx) => {
        const [lo] = await tx.insert(schema.learningObjects).values({ tenantId: ctx.tenantId, pathwayId, kind: "assessment", title: built.asset.title, position: position++ }).returning();
        await tx.insert(schema.loNodeLinks).values([...new Set(built.asset.node_ids)].map((s) => ({ tenantId: ctx.tenantId, loId: lo!.id, genomeId, stableId: s })));
        await this.storeVersion(tx, ctx, lo!.id, 1, built.asset, "generated", built.reports, gen.runId);
      });
      await setStatus("draft");
      await this.tdb.run(ctx, (tx) => this.tdb.audit(tx, ctx, "pathway.generated", "pathway", pathwayId, { assets: position, provider: ai.mode }));
    } catch (e) {
      this.log.error(`pathway ${pathwayId} generation failed: ${String(e)}`);
      await setStatus(`failed: ${String(e).slice(0, 200)}`);
    }
  }

  async loadAsset(tx: Tx, loId: string) {
    const [lo] = await tx.select().from(schema.learningObjects).where(eq(schema.learningObjects.id, loId));
    if (!lo) return null;
    const [v] = await tx.select().from(schema.loVersions).where(and(eq(schema.loVersions.loId, loId), eq(schema.loVersions.version, lo.currentVersion)));
    return { lo, version: v! };
  }
}
