import { Body, Controller, Get, Inject, Param, ParseUUIDPipe, Post, Query } from "@nestjs/common";
import { ApiBody, ApiOperation, ApiTags } from "@nestjs/swagger";
import { and, asc, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { schema } from "@prism/db";
import { GenomeContent } from "@prism/genome-schema";
import { diffGenomes } from "@prism/genome-vcs";
import { Can } from "../common/auth.guard";
import { Ctx, type RequestContext } from "../common/context";
import { conflict, parse } from "../common/errors";
import { TenantDb } from "../common/tenant-db";
import { loadContract, renderProblem } from "./contracts.controller";
import { GenomeService } from "./genome.service";

const BranchName = z.string().min(1).max(60).regex(/^[a-z0-9][a-z0-9/_-]*$/, "lowercase letters, digits, / _ -");
const CommitBody = z.object({ content: z.unknown(), message: z.string().min(3).max(500), expected_head: z.uuid() });
const ResolutionSchema = z.object({ type: z.enum(["field", "delete_modify", "role", "cycle", "invalid"]), stable_id: z.string().optional(), field: z.string().optional(), choose: z.enum(["ours", "theirs"]) });

@ApiTags("design — competency genome")
@Controller()
export class GenomesController {
  constructor(@Inject(TenantDb) private tdb: TenantDb, @Inject(GenomeService) private genomes: GenomeService) {}

  @Post("contracts/:id/genome")
  @Can("genome:edit")
  @ApiOperation({ summary: "Draft the competency genome for a SIGNED contract (AI) and commit it to main" })
  async create(@Ctx() ctx: RequestContext, @Param("id", ParseUUIDPipe) contractId: string) {
    const { c, behaviors } = await this.tdb.run(ctx, async (tx) => {
      const c = await loadContract(tx, contractId);
      if (c.status !== "signed") throw conflict("the outcome contract must be signed before design starts");
      const [existing] = await tx.select().from(schema.genomes).where(eq(schema.genomes.contractId, contractId));
      if (existing) throw conflict("this contract already has a genome", { genome_id: existing.id });
      const behaviors = (await tx.select().from(schema.targetBehaviors).where(eq(schema.targetBehaviors.contractId, contractId)).orderBy(asc(schema.targetBehaviors.position))).map((b) => b.description);
      return { c, behaviors };
    });
    const draft = await this.tdb.ai(ctx).draftGenome({ kpi_name: c.kpiName, audience: c.audience, behaviors, problem: renderProblem(c, behaviors) });
    return this.tdb.run(ctx, async (tx) => {
      const [g] = await tx.insert(schema.genomes).values({ tenantId: ctx.tenantId, contractId, title: `${c.audience} — ${c.kpiName}` }).returning();
      const { commit } = await this.genomes.writeCommit(tx, ctx, g!.id, draft.data, [], `Initial draft (${draft.provider})`, draft.runId);
      await tx.insert(schema.genomeBranches).values({ tenantId: ctx.tenantId, genomeId: g!.id, name: "main", headCommitId: commit.id, isProtected: true, createdBy: ctx.userId });
      await this.tdb.audit(tx, ctx, "genome.create", "genome", g!.id, { contract: contractId, commit: commit.id, provider: draft.provider });
      return { genome: g, commit, provider: draft.provider };
    });
  }

  @Get("genomes/:id")
  @Can("genome:view")
  @ApiOperation({ summary: "Genome with branches and its contract" })
  get(@Ctx() ctx: RequestContext, @Param("id", ParseUUIDPipe) id: string) {
    return this.tdb.run(ctx, async (tx) => {
      const g = await this.genomes.genome(tx, id);
      const branches = await tx.select().from(schema.genomeBranches).where(eq(schema.genomeBranches.genomeId, id)).orderBy(asc(schema.genomeBranches.createdAt));
      const contract = await loadContract(tx, g.contractId);
      const pending = await tx.select().from(schema.approvals).where(and(eq(schema.approvals.subjectType, "genome_merge"), eq(schema.approvals.subjectId, id), eq(schema.approvals.status, "pending")));
      return { genome: g, branches, contract, pendingMerges: pending };
    });
  }

  @Get("genomes/:id/branches/:branch")
  @Can("genome:view")
  @ApiOperation({ summary: "Head content of a branch, plus coverage (gap heatmap)" })
  branch(@Ctx() ctx: RequestContext, @Param("id", ParseUUIDPipe) id: string, @Param("branch") name: string) {
    return this.tdb.run(ctx, async (tx) => {
      const b = await this.genomes.branch(tx, id, decodeURIComponent(name));
      const { commit, content } = await this.genomes.commitContent(tx, b.headCommitId);
      const coverage = await this.genomes.coverage(tx, id, b.name);
      return { branch: b, commit, content, coverage };
    });
  }

  @Post("genomes/:id/branches")
  @Can("genome:edit")
  @ApiOperation({ summary: "Create a branch from another branch" })
  createBranch(@Ctx() ctx: RequestContext, @Param("id", ParseUUIDPipe) id: string, @Body() body: unknown) {
    const b = parse(z.object({ name: BranchName, from: z.string().default("main") }), body);
    return this.tdb.run(ctx, async (tx) => {
      await this.genomes.genome(tx, id);
      const head = await this.genomes.resolveRef(tx, id, b.from);
      const [row] = await tx.insert(schema.genomeBranches).values({ tenantId: ctx.tenantId, genomeId: id, name: b.name, headCommitId: head, createdBy: ctx.userId }).onConflictDoNothing().returning();
      if (!row) throw conflict(`branch "${b.name}" already exists`);
      await this.tdb.audit(tx, ctx, "genome.branch", "genome", id, { name: b.name, from: b.from });
      return row;
    });
  }

  @Post("genomes/:id/branches/:branch/commits")
  @Can("genome:edit")
  @ApiOperation({ summary: "Commit new genome content to an unprotected branch (optimistic concurrency via expected_head)" })
  @ApiBody({ schema: { type: "object", properties: { content: z.toJSONSchema(GenomeContent, { io: "input", unrepresentable: "any" }) as object, message: { type: "string" }, expected_head: { type: "string", format: "uuid" } } } })
  commit(@Ctx() ctx: RequestContext, @Param("id", ParseUUIDPipe) id: string, @Param("branch") name: string, @Body() body: unknown) {
    const b = parse(CommitBody, body);
    return this.tdb.run(ctx, async (tx) => {
      const br = await this.genomes.branch(tx, id, decodeURIComponent(name));
      if (br.isProtected) throw conflict(`"${br.name}" is protected — commit to a branch and request a merge`);
      if (br.headCommitId !== b.expected_head) throw conflict("branch has new commits since you loaded it", { head: br.headCommitId });
      const { commit, content } = await this.genomes.writeCommit(tx, ctx, id, b.content, [br.headCommitId], b.message);
      await this.genomes.moveBranch(tx, br.id, br.headCommitId, commit.id);
      await this.tdb.audit(tx, ctx, "genome.commit", "genome", id, { branch: br.name, commit: commit.id, message: b.message });
      return { commit, content };
    });
  }

  @Get("genomes/:id/commits")
  @Can("genome:view")
  @ApiOperation({ summary: "Commit log (all commits, newest first)" })
  commits(@Ctx() ctx: RequestContext, @Param("id", ParseUUIDPipe) id: string) {
    return this.tdb.run(ctx, async (tx) => {
      const rows = await tx.select({ c: schema.genomeCommits, author: schema.users.name }).from(schema.genomeCommits)
        .leftJoin(schema.users, eq(schema.users.id, schema.genomeCommits.authorId))
        .where(eq(schema.genomeCommits.genomeId, id)).orderBy(desc(schema.genomeCommits.createdAt));
      return rows.map((r) => ({ ...r.c, authorName: r.author }));
    });
  }

  @Get("genomes/:id/diff")
  @Can("genome:view")
  @ApiOperation({ summary: "Diff between two refs (branch names or commit ids)" })
  diff(@Ctx() ctx: RequestContext, @Param("id", ParseUUIDPipe) id: string, @Query("from") from: string, @Query("to") to: string) {
    return this.tdb.run(ctx, async (tx) => {
      const [a, b] = await Promise.all([this.genomes.resolveRef(tx, id, from), this.genomes.resolveRef(tx, id, to)]);
      const [ca, cb] = await Promise.all([this.genomes.commitContent(tx, a), this.genomes.commitContent(tx, b)]);
      return diffGenomes(ca.content, cb.content);
    });
  }

  @Get("genomes/:id/merge-preview")
  @Can("genome:view")
  @ApiOperation({ summary: "What merging source into target would do (fast-forward, three-way, or conflicts)" })
  preview(@Ctx() ctx: RequestContext, @Param("id", ParseUUIDPipe) id: string, @Query("source") source: string, @Query("target") target = "main") {
    return this.tdb.run(ctx, (tx) => this.genomes.previewMerge(tx, id, source, target));
  }

  @Post("genomes/:id/branches/:branch/sync")
  @Can("genome:edit")
  @ApiOperation({ summary: "Merge target into this branch with conflict resolutions (creates a merge commit on the branch)" })
  sync(@Ctx() ctx: RequestContext, @Param("id", ParseUUIDPipe) id: string, @Param("branch") name: string, @Body() body: unknown) {
    const b = parse(z.object({ target: z.string().default("main"), resolutions: z.array(ResolutionSchema).default([]) }), body);
    return this.tdb.run(ctx, async (tx) => {
      const commit = await this.genomes.syncBranch(tx, ctx, id, decodeURIComponent(name), b.target, b.resolutions);
      await this.tdb.audit(tx, ctx, "genome.sync", "genome", id, { branch: name, target: b.target, commit: commit.id, resolutions: b.resolutions });
      return commit;
    });
  }

  @Post("genomes/:id/merge-requests")
  @Can("genome:request_merge")
  @ApiOperation({ summary: "Request approval to merge a branch into main (the genome publish gate)" })
  requestMerge(@Ctx() ctx: RequestContext, @Param("id", ParseUUIDPipe) id: string, @Body() body: unknown) {
    const b = parse(z.object({ source: BranchName, target: z.string().default("main"), note: z.string().max(1000).optional() }), body);
    return this.tdb.run(ctx, async (tx) => {
      const p = await this.genomes.previewMerge(tx, id, b.source, b.target);
      if (p.kind === "up_to_date") throw conflict("nothing to merge");
      if (p.kind === "conflicted") throw conflict("resolve conflicts first (sync the branch with main)", { conflicts: p.conflicts });
      const [a] = await tx.insert(schema.approvals).values({
        tenantId: ctx.tenantId, subjectType: "genome_merge", subjectId: id, requestedBy: ctx.userId,
        payload: { source: b.source, target: b.target, kind: p.kind, source_head: p.sourceHead, target_head: p.targetHead, note: b.note ?? null, diff: p.diff },
      }).returning();
      await this.tdb.audit(tx, ctx, "genome.merge_request", "genome", id, { approval: a!.id, source: b.source });
      return a;
    });
  }
}
