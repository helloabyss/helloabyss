import { Controller, Get, Inject, Param, ParseUUIDPipe } from "@nestjs/common";
import { ApiOperation, ApiTags } from "@nestjs/swagger";
import { and, eq, inArray, sql } from "drizzle-orm";
import { schema } from "@prism/db";
import type { GenomeContent } from "@prism/genome-schema";
import { Can } from "../common/auth.guard";
import { Ctx, type RequestContext } from "../common/context";
import { must } from "../common/errors";
import { TenantDb } from "../common/tenant-db";
import { itemAnalysis, nodeMastery, type Answer } from "./analytics";

@ApiTags("evaluation — analytics")
@Controller("analytics")
export class AnalyticsController {
  constructor(@Inject(TenantDb) private tdb: TenantDb) {}

  @Get("pathways/:id")
  @Can("analytics:view")
  @ApiOperation({ summary: "Completion funnel, mastery by genome node, and item analysis for a pathway (Kirkpatrick L1 proxy + L2)" })
  pathway(@Ctx() ctx: RequestContext, @Param("id", ParseUUIDPipe) id: string) {
    return this.tdb.run(ctx, async (tx) => {
      const [p] = await tx.select().from(schema.pathways).where(eq(schema.pathways.id, id));
      const pathway = must(p, "pathway");
      const [contract] = await tx.select().from(schema.outcomeContracts).where(eq(schema.outcomeContracts.id, pathway.contractId));
      const [commit] = await tx.select().from(schema.genomeCommits).where(eq(schema.genomeCommits.id, pathway.builtFromCommitId));
      const [snap] = await tx.select().from(schema.genomeSnapshots).where(eq(schema.genomeSnapshots.hash, commit!.snapshotHash));
      const genome = snap!.content as GenomeContent;
      const pubIds = (await tx.select({ id: schema.publications.id }).from(schema.publications).where(eq(schema.publications.pathwayId, id))).map((x) => x.id);
      const none = ["00000000-0000-0000-0000-000000000000"];
      const enr = await tx.select({ status: schema.enrollments.status, n: sql<number>`count(*)::int` }).from(schema.enrollments).where(inArray(schema.enrollments.publicationId, pubIds.length ? pubIds : none)).groupBy(schema.enrollments.status);
      const enrIds = (await tx.select({ id: schema.enrollments.id }).from(schema.enrollments).where(inArray(schema.enrollments.publicationId, pubIds.length ? pubIds : none))).map((x) => x.id);
      const ids = enrIds.length ? enrIds : none;
      const answered = await tx.select({ userId: schema.xapiStatements.userId, itemId: schema.xapiStatements.itemId, nodeId: schema.xapiStatements.genomeStableId, success: schema.xapiStatements.success, ts: schema.xapiStatements.timestamp })
        .from(schema.xapiStatements).where(and(inArray(schema.xapiStatements.enrollmentId, ids), eq(schema.xapiStatements.verb, "answered")));
      const passed = await tx.select({ n: sql<number>`count(distinct ${schema.xapiStatements.enrollmentId})::int` }).from(schema.xapiStatements).where(and(inArray(schema.xapiStatements.enrollmentId, ids), eq(schema.xapiStatements.verb, "passed")));
      const answers: Answer[] = answered.map((a) => ({ userId: a.userId!, itemId: a.itemId!, nodeId: a.nodeId, success: !!a.success, timestamp: a.ts.getTime() }));
      const count = (s: string) => enr.find((e) => e.status === s)?.n ?? 0;
      const enrolled = enr.reduce((n, e) => n + e.n, 0);
      const titles = Object.fromEntries(genome.nodes.map((n) => [n.stable_id, { title: n.title, critical: n.critical }]));
      return {
        pathway: { id: pathway.id, title: pathway.title },
        contract: contract ? { id: contract.id, title: contract.title, kpi: contract.kpiName, baseline: contract.baseline, target: contract.target, unit: contract.kpiUnit } : null,
        funnel: { enrolled, started: count("in_progress") + count("completed"), completed: count("completed"), passed: passed[0]?.n ?? 0 },
        mastery: nodeMastery(answers).map((m) => ({ ...m, ...titles[m.nodeId] })),
        items: itemAnalysis(answers),
        uncovered: genome.nodes.filter((n) => !answers.some((a) => a.nodeId === n.stable_id)).map((n) => ({ stable_id: n.stable_id, title: n.title })),
        kirkpatrick: {
          l1: "Not measured in Phase 1 (reaction surveys arrive in Phase 2).",
          l2: "Measured: first-attempt correctness per genome node.",
          l3: "Not measured in Phase 1 (behaviour observation / scenario transfer in Phase 2).",
          l4: "Not measured in Phase 1 (KPI integrations in Phase 3). The contract's baseline is recorded so impact can be measured against it later.",
        },
      };
    });
  }

  @Get("overview")
  @Can("analytics:view")
  @ApiOperation({ summary: "Per-contract status overview" })
  overview(@Ctx() ctx: RequestContext) {
    return this.tdb.run(ctx, async (tx) => {
      const contracts = await tx.select().from(schema.outcomeContracts);
      const pathways = await tx.select().from(schema.pathways);
      const enr = await tx.select({ pathwayId: schema.publications.pathwayId, status: schema.enrollments.status, n: sql<number>`count(*)::int` })
        .from(schema.enrollments).innerJoin(schema.publications, eq(schema.publications.id, schema.enrollments.publicationId)).groupBy(schema.publications.pathwayId, schema.enrollments.status);
      return contracts.map((c) => {
        const ps = pathways.filter((p) => p.contractId === c.id);
        const e = enr.filter((x) => ps.some((p) => p.id === x.pathwayId));
        return { id: c.id, title: c.title, status: c.status, kpi: c.kpiName, baseline: c.baseline, target: c.target, unit: c.kpiUnit, pathways: ps.length, enrolled: e.reduce((n, x) => n + x.n, 0), completed: e.filter((x) => x.status === "completed").reduce((n, x) => n + x.n, 0) };
      });
    });
  }
}
