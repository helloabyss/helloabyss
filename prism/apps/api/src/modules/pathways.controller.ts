import { Body, Controller, Get, Inject, Param, ParseUUIDPipe, Post, Put } from "@nestjs/common";
import { ApiBody, ApiOperation, ApiTags } from "@nestjs/swagger";
import { and, asc, desc, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { schema } from "@prism/db";
import type { GenomeContent } from "@prism/genome-schema";
import { LearningAsset, ruleCatalogue, scoreAsset } from "@prism/pedagogy-engine";
import { Can } from "../common/auth.guard";
import { Ctx, type RequestContext } from "../common/context";
import { conflict, must, notFound, parse } from "../common/errors";
import { TenantDb } from "../common/tenant-db";
import { GenomeService } from "./genome.service";
import { houseStyle, nodeInfoMap, PathwayService } from "./pathway.service";

@ApiTags("development — pathways & assets")
@Controller()
export class PathwaysController {
  constructor(@Inject(TenantDb) private tdb: TenantDb, @Inject(GenomeService) private genomes: GenomeService, @Inject(PathwayService) private paths: PathwayService) {}

  private async genomeFor(tx: Parameters<Parameters<TenantDb["run"]>[1]>[0], pathwayId: string) {
    const [p] = await tx.select().from(schema.pathways).where(eq(schema.pathways.id, pathwayId));
    const pathway = must(p, "pathway");
    const { content } = await this.genomes.commitContent(tx, pathway.builtFromCommitId);
    return { pathway, content };
  }

  @Post("genomes/:id/pathways")
  @Can("pathway:generate")
  @ApiOperation({ summary: "Generate a full pathway (lessons + assessment) from the head of main. Runs in the background; poll GET /pathways/:id" })
  @ApiBody({ schema: { type: "object", properties: { title: { type: "string" } } } })
  async generate(@Ctx() ctx: RequestContext, @Param("id", ParseUUIDPipe) genomeId: string, @Body() body: unknown) {
    const b = parse(z.object({ title: z.string().min(3).max(200).optional() }), body ?? {});
    const pathway = await this.tdb.run(ctx, async (tx) => {
      const g = await this.genomes.genome(tx, genomeId);
      const main = await this.genomes.branch(tx, genomeId, "main");
      const [contract] = await tx.select().from(schema.outcomeContracts).where(eq(schema.outcomeContracts.id, g.contractId));
      const [p] = await tx.insert(schema.pathways).values({
        tenantId: ctx.tenantId, contractId: g.contractId, genomeId, builtFromCommitId: main.headCommitId,
        title: b.title ?? `${contract!.title} — pathway`, status: "generating:0/?", createdBy: ctx.userId,
      }).returning();
      await this.tdb.audit(tx, ctx, "pathway.generate", "pathway", p!.id, { genome: genomeId, commit: main.headCommitId });
      return p!;
    });
    void this.paths.generate(ctx, pathway.id);
    return pathway;
  }

  @Get("pathways/:id")
  @Can("pathway:view")
  @ApiOperation({ summary: "Pathway with its learning objects, current versions and latest pedagogy reports" })
  get(@Ctx() ctx: RequestContext, @Param("id", ParseUUIDPipe) id: string) {
    return this.tdb.run(ctx, async (tx) => {
      const { pathway, content } = await this.genomeFor(tx, id);
      const los = await tx.select().from(schema.learningObjects).where(eq(schema.learningObjects.pathwayId, id)).orderBy(asc(schema.learningObjects.position));
      const ids = los.map((l) => l.id).concat(["00000000-0000-0000-0000-000000000000"]);
      const versions = await tx.select().from(schema.loVersions).where(inArray(schema.loVersions.loId, ids));
      const vIds = versions.map((v) => v.id).concat(["00000000-0000-0000-0000-000000000000"]);
      const reports = await tx.select().from(schema.pedagogyReports).where(inArray(schema.pedagogyReports.loVersionId, vIds)).orderBy(desc(schema.pedagogyReports.revisionRound));
      const links = await tx.select().from(schema.loNodeLinks).where(inArray(schema.loNodeLinks.loId, ids));
      const items = los.map((lo) => {
        const v = versions.find((x) => x.loId === lo.id && x.version === lo.currentVersion);
        const rs = reports.filter((r) => r.loVersionId === v?.id);
        return { ...lo, nodeIds: links.filter((l) => l.loId === lo.id).map((l) => l.stableId), version: v ? { id: v.id, version: v.version, source: v.source, createdAt: v.createdAt } : null, report: rs[0] ?? null, revisionRounds: rs.length - 1 };
      });
      const publications = await tx.select().from(schema.publications).where(eq(schema.publications.pathwayId, id)).orderBy(desc(schema.publications.createdAt));
      return { pathway, genomeNodes: content.nodes.map((n) => ({ stable_id: n.stable_id, title: n.title, kind: n.kind })), items, publications };
    });
  }

  @Get("learning-objects/:id")
  @Can("pathway:view")
  @ApiOperation({ summary: "A learning object: current content, all versions, all reports, and the rule catalogue" })
  getLo(@Ctx() ctx: RequestContext, @Param("id", ParseUUIDPipe) id: string) {
    return this.tdb.run(ctx, async (tx) => {
      const a = await this.paths.loadAsset(tx, id);
      if (!a) throw notFound("learning object");
      const versions = await tx.select({ id: schema.loVersions.id, version: schema.loVersions.version, source: schema.loVersions.source, createdAt: schema.loVersions.createdAt, aiRunId: schema.loVersions.aiRunId }).from(schema.loVersions).where(eq(schema.loVersions.loId, id)).orderBy(desc(schema.loVersions.version));
      const reports = await tx.select().from(schema.pedagogyReports).where(eq(schema.pedagogyReports.loVersionId, a.version.id)).orderBy(asc(schema.pedagogyReports.revisionRound));
      const links = await tx.select().from(schema.loNodeLinks).where(eq(schema.loNodeLinks.loId, id));
      const approvals = await tx.select().from(schema.approvals).where(and(eq(schema.approvals.subjectType, "asset"), eq(schema.approvals.subjectId, id))).orderBy(desc(schema.approvals.createdAt));
      let aiRun = null;
      if (a.version.aiRunId) [aiRun] = await tx.select({ id: schema.aiRuns.id, provider: schema.aiRuns.provider, model: schema.aiRuns.model, promptId: schema.aiRuns.promptId, promptVersion: schema.aiRuns.promptVersion, createdAt: schema.aiRuns.createdAt }).from(schema.aiRuns).where(eq(schema.aiRuns.id, a.version.aiRunId));
      return { lo: a.lo, content: a.version.content, version: a.version, versions, reports, nodeIds: links.map((l) => l.stableId), approvals, aiRun, rules: ruleCatalogue() };
    });
  }

  @Put("learning-objects/:id")
  @Can("asset:edit")
  @ApiOperation({ summary: "Save a human edit as a new version; it is re-scored immediately" })
  edit(@Ctx() ctx: RequestContext, @Param("id", ParseUUIDPipe) id: string, @Body() body: unknown) {
    const b = parse(z.object({ content: LearningAsset }), body);
    return this.tdb.run(ctx, async (tx) => {
      const a = must(await this.paths.loadAsset(tx, id), "learning object");
      if (a.lo.status === "published" || a.lo.status === "in_review") throw conflict(`asset is ${a.lo.status}; withdraw it first`);
      const { pathway, content } = await this.genomeFor(tx, a.lo.pathwayId);
      const valid = new Set(content.nodes.map((n) => n.stable_id));
      const bad = b.content.node_ids.filter((n) => !valid.has(n));
      if (bad.length) throw conflict("asset references nodes that are not in the pathway's genome commit", { nodes: bad });
      const report = scoreAsset(b.content, { nodes: nodeInfoMap(content), style: await houseStyle(tx) });
      await tx.delete(schema.loNodeLinks).where(eq(schema.loNodeLinks.loId, id));
      await tx.insert(schema.loNodeLinks).values(b.content.node_ids.map((s) => ({ tenantId: ctx.tenantId, loId: id, genomeId: pathway.genomeId, stableId: s })));
      const v = await this.paths.storeVersion(tx, ctx, id, a.lo.currentVersion + 1, b.content, "human_edit", [{ report, applied: [], round: 0 }]);
      await this.tdb.audit(tx, ctx, "asset.edit", "learning_object", id, { version: v.version, score: report.overall_score });
      return { version: v, report };
    });
  }

  @Post("learning-objects/:id/revise")
  @Can("asset:edit")
  @ApiOperation({ summary: "Run the score → auto-revise loop on the current version" })
  async revise(@Ctx() ctx: RequestContext, @Param("id", ParseUUIDPipe) id: string) {
    const { a, content, style } = await this.tdb.run(ctx, async (tx) => {
      const a = must(await this.paths.loadAsset(tx, id), "learning object");
      const { content } = await this.genomeFor(tx, a.lo.pathwayId);
      return { a, content, style: await houseStyle(tx) };
    });
    const built = await this.paths.buildAsset(this.tdb.ai(ctx), a.version.content as LearningAsset, nodeInfoMap(content), style);
    return this.tdb.run(ctx, async (tx) => {
      const v = await this.paths.storeVersion(tx, ctx, id, a.lo.currentVersion + 1, built.asset, "auto_revised", built.reports);
      await this.tdb.audit(tx, ctx, "asset.revise", "learning_object", id, { version: v.version });
      return { version: v, report: built.reports[built.reports.length - 1]!.report };
    });
  }

  @Post("learning-objects/:id/request-review")
  @Can("asset:request_review")
  @ApiOperation({ summary: "Send an asset to SME review (asset publish gate). Requires a passing report or a recorded override reason" })
  requestReview(@Ctx() ctx: RequestContext, @Param("id", ParseUUIDPipe) id: string, @Body() body: unknown) {
    const b = parse(z.object({ override_reason: z.string().min(10).max(1000).optional() }), body ?? {});
    return this.tdb.run(ctx, async (tx) => {
      const a = must(await this.paths.loadAsset(tx, id), "learning object");
      if (!["draft", "needs_review"].includes(a.lo.status)) throw conflict(`asset is ${a.lo.status}`);
      const [r] = await tx.select().from(schema.pedagogyReports).where(eq(schema.pedagogyReports.loVersionId, a.version.id)).orderBy(desc(schema.pedagogyReports.revisionRound)).limit(1);
      if (!r?.passed && !b.override_reason) throw conflict("the current version does not pass the Pedagogy Engine; fix it or give an override reason");
      await tx.update(schema.learningObjects).set({ status: "in_review" }).where(eq(schema.learningObjects.id, id));
      const [ap] = await tx.insert(schema.approvals).values({ tenantId: ctx.tenantId, subjectType: "asset", subjectId: id, requestedBy: ctx.userId, payload: { version: a.lo.currentVersion, title: a.lo.title, score: r?.overallScore ?? null, passed: r?.passed ?? false, override_reason: b.override_reason ?? null } }).returning();
      await this.tdb.audit(tx, ctx, b.override_reason ? "asset.request_review_override" : "asset.request_review", "learning_object", id, { approval: ap!.id, override_reason: b.override_reason ?? null });
      return ap;
    });
  }

  @Get("pedagogy/rules")
  @Can("pathway:view")
  @ApiOperation({ summary: "Pedagogy Engine rule catalogue with citations" })
  rules() {
    return ruleCatalogue();
  }
}

export type { GenomeContent };
