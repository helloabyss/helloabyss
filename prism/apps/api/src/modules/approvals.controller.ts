import { Body, Controller, Get, Inject, Param, ParseUUIDPipe, Post, Query } from "@nestjs/common";
import { ApiBody, ApiOperation, ApiTags } from "@nestjs/swagger";
import { desc, eq } from "drizzle-orm";
import { z } from "zod";
import { schema } from "@prism/db";
import { Can } from "../common/auth.guard";
import { Ctx, type RequestContext } from "../common/context";
import { conflict, forbidden, must, parse } from "../common/errors";
import type { Permission } from "../common/permissions";
import { TenantDb } from "../common/tenant-db";
import { GenomeService } from "./genome.service";

const DecideBody = z.object({ decision: z.enum(["approved", "rejected"]), comment: z.string().max(2000).optional() });
const NEEDS: Record<string, Permission> = { contract: "approval:decide_contract", genome_merge: "approval:decide_merge", asset: "approval:decide_asset" };

/**
 * The human-in-the-loop gates: contract sign-off, genome publish (merge to
 * main), asset publish. Separation of duties: nobody approves their own request.
 */
@ApiTags("approvals")
@Controller("approvals")
export class ApprovalsController {
  constructor(@Inject(TenantDb) private tdb: TenantDb, @Inject(GenomeService) private genomes: GenomeService) {}

  @Get()
  @Can("approval:view")
  @ApiOperation({ summary: "List approvals (default: pending)" })
  list(@Ctx() ctx: RequestContext, @Query("status") status = "pending") {
    return this.tdb.run(ctx, async (tx) => {
      const rows = await tx.select({ a: schema.approvals, requester: schema.users.name }).from(schema.approvals)
        .leftJoin(schema.users, eq(schema.users.id, schema.approvals.requestedBy))
        .where(status === "all" ? undefined : eq(schema.approvals.status, status as "pending"))
        .orderBy(desc(schema.approvals.createdAt)).limit(200);
      return rows.map((r) => ({ ...r.a, requesterName: r.requester, canDecide: ctx.permissions.includes(NEEDS[r.a.subjectType]!) && r.a.requestedBy !== ctx.userId }));
    });
  }

  @Post(":id/decide")
  @ApiOperation({ summary: "Approve or reject. Approving performs the gated action (sign, merge, approve asset)" })
  @ApiBody({ schema: z.toJSONSchema(DecideBody) as object })
  decide(@Ctx() ctx: RequestContext, @Param("id", ParseUUIDPipe) id: string, @Body() body: unknown) {
    const b = parse(DecideBody, body);
    return this.tdb.run(ctx, async (tx) => {
      const [row] = await tx.select().from(schema.approvals).where(eq(schema.approvals.id, id)).for("update");
      const a = must(row, "approval");
      if (!ctx.permissions.includes(NEEDS[a.subjectType]!)) throw forbidden(`missing permission: ${NEEDS[a.subjectType]}`);
      if (a.requestedBy === ctx.userId) throw forbidden("separation of duties: you cannot decide your own request");
      if (a.status !== "pending") throw conflict(`approval is already ${a.status}`);
      const approved = b.decision === "approved";
      let effect: Record<string, unknown> = {};

      if (a.subjectType === "contract") {
        await tx.update(schema.outcomeContracts).set(approved ? { status: "signed", signedBy: ctx.userId, signedAt: new Date(), updatedAt: new Date() } : { status: "diagnosing", updatedAt: new Date() }).where(eq(schema.outcomeContracts.id, a.subjectId));
        effect = { contract: approved ? "signed" : "returned" };
      } else if (a.subjectType === "genome_merge" && approved) {
        const p = a.payload as { source: string; target: string };
        effect = await this.genomes.performMerge(tx, ctx, a.subjectId, p.source, p.target);
      } else if (a.subjectType === "asset") {
        await tx.update(schema.learningObjects).set({ status: approved ? "approved" : "needs_review" }).where(eq(schema.learningObjects.id, a.subjectId));
        effect = { asset: approved ? "approved" : "returned" };
      }

      const [u] = await tx.update(schema.approvals).set({ status: b.decision, decidedBy: ctx.userId, decidedAt: new Date(), comment: b.comment }).where(eq(schema.approvals.id, id)).returning();
      await this.tdb.audit(tx, ctx, `approval.${b.decision}`, a.subjectType, a.subjectId, { approval: id, comment: b.comment ?? null, effect });
      return { approval: u, effect };
    });
  }
}
