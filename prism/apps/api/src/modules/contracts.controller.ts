import { Body, Controller, Get, Inject, Param, ParseUUIDPipe, Patch, Post } from "@nestjs/common";
import { ApiBody, ApiOperation, ApiTags } from "@nestjs/swagger";
import { and, asc, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { schema, type Tx } from "@prism/db";
import { emptyBemState, CELL_LABELS, type AskedQuestion, type BemState, type DiagnosisOutcome } from "@prism/ai";
import { Can } from "../common/auth.guard";
import { Ctx, type RequestContext } from "../common/context";
import { conflict, must, parse } from "../common/errors";
import { TenantDb } from "../common/tenant-db";

const ContractBody = z.object({
  title: z.string().min(3).max(200),
  kpi_name: z.string().min(2).max(200),
  kpi_unit: z.string().min(1).max(60),
  kpi_direction: z.enum(["decrease", "increase"]),
  baseline: z.number(),
  target: z.number(),
  deadline: z.iso.date(),
  audience: z.string().min(2).max(300),
  audience_size: z.number().int().positive().optional(),
  business_context: z.string().max(4000).default(""),
  constraints: z.array(z.string().max(300)).max(20).default([]),
  behaviors: z.array(z.object({ description: z.string().min(3).max(400), metric: z.string().max(200).optional() })).min(1).max(12),
}).refine((c) => (c.kpi_direction === "decrease" ? c.target < c.baseline : c.target > c.baseline), {
  message: "target must improve on baseline in the stated direction", path: ["target"],
});

const AnswerBody = z.object({ answer: z.string().max(4000).default(""), option_index: z.number().int().min(0).max(5).optional() });

export function renderProblem(c: typeof schema.outcomeContracts.$inferSelect, behaviors: string[]): string {
  return [
    `KPI: ${c.kpiName} (${c.kpiUnit}). Baseline ${c.baseline}, target ${c.target} by ${c.deadline} (${c.kpiDirection === "decrease" ? "lower is better" : "higher is better"}).`,
    `Audience: ${c.audience}${c.audienceSize ? ` (~${c.audienceSize} people)` : ""}.`,
    c.businessContext ? `Context: ${c.businessContext}` : "",
    behaviors.length ? `Behaviours believed to move the KPI:\n${behaviors.map((b) => `- ${b}`).join("\n")}` : "",
  ].filter(Boolean).join("\n");
}

export async function loadContract(tx: Tx, id: string) {
  const [c] = await tx.select().from(schema.outcomeContracts).where(eq(schema.outcomeContracts.id, id));
  return must(c, "contract");
}

@ApiTags("analysis — outcome contracts")
@Controller("contracts")
export class ContractsController {
  constructor(@Inject(TenantDb) private tdb: TenantDb) {}

  @Get()
  @Can("contract:view")
  @ApiOperation({ summary: "List outcome contracts" })
  list(@Ctx() ctx: RequestContext) {
    return this.tdb.run(ctx, (tx) => tx.select().from(schema.outcomeContracts).orderBy(desc(schema.outcomeContracts.createdAt)));
  }

  @Post()
  @Can("contract:edit")
  @ApiOperation({ summary: "Create a draft outcome contract from a business problem" })
  @ApiBody({ schema: z.toJSONSchema(ContractBody, { unrepresentable: "any" }) as object })
  create(@Ctx() ctx: RequestContext, @Body() body: unknown) {
    const b = parse(ContractBody, body);
    return this.tdb.run(ctx, async (tx) => {
      const [c] = await tx.insert(schema.outcomeContracts).values({
        tenantId: ctx.tenantId, title: b.title, kpiName: b.kpi_name, kpiUnit: b.kpi_unit, kpiDirection: b.kpi_direction,
        baseline: b.baseline, target: b.target, deadline: b.deadline, audience: b.audience, audienceSize: b.audience_size,
        businessContext: b.business_context, constraints: b.constraints, createdBy: ctx.userId,
      }).returning();
      await tx.insert(schema.targetBehaviors).values(b.behaviors.map((x, i) => ({ tenantId: ctx.tenantId, contractId: c!.id, description: x.description, metric: x.metric, position: i })));
      await tx.insert(schema.kpiSeries).values({ tenantId: ctx.tenantId, contractId: c!.id, observedAt: new Date().toISOString().slice(0, 10), value: b.baseline, source: "baseline (entered at contract creation)" });
      await this.tdb.audit(tx, ctx, "contract.create", "contract", c!.id, { title: b.title });
      return c;
    });
  }

  @Get(":id")
  @Can("contract:view")
  @ApiOperation({ summary: "Contract with behaviours, diagnosis, genome and pathways — the trace root" })
  get(@Ctx() ctx: RequestContext, @Param("id", ParseUUIDPipe) id: string) {
    return this.tdb.run(ctx, async (tx) => {
      const c = await loadContract(tx, id);
      const behaviors = await tx.select().from(schema.targetBehaviors).where(eq(schema.targetBehaviors.contractId, id)).orderBy(asc(schema.targetBehaviors.position));
      const [session] = await tx.select().from(schema.diagnosisSessions).where(eq(schema.diagnosisSessions.contractId, id)).orderBy(desc(schema.diagnosisSessions.createdAt)).limit(1);
      const turns = session ? await tx.select().from(schema.diagnosisTurns).where(eq(schema.diagnosisTurns.sessionId, session.id)).orderBy(asc(schema.diagnosisTurns.seq)) : [];
      const [genome] = await tx.select().from(schema.genomes).where(eq(schema.genomes.contractId, id));
      const pathways = await tx.select().from(schema.pathways).where(eq(schema.pathways.contractId, id));
      const approvals = await tx.select().from(schema.approvals).where(and(eq(schema.approvals.subjectType, "contract"), eq(schema.approvals.subjectId, id))).orderBy(desc(schema.approvals.createdAt));
      return { contract: c, behaviors, diagnosis: session ? { session, turns } : null, genome: genome ?? null, pathways, approvals, cellLabels: CELL_LABELS };
    });
  }

  @Patch(":id")
  @Can("contract:edit")
  @ApiOperation({ summary: "Edit a contract (draft or diagnosing only — signed contracts are immutable)" })
  update(@Ctx() ctx: RequestContext, @Param("id", ParseUUIDPipe) id: string, @Body() body: unknown) {
    const b = parse(z.object({ title: z.string().min(3).max(200).optional(), business_context: z.string().max(4000).optional(), audience_size: z.number().int().positive().optional() }), body);
    return this.tdb.run(ctx, async (tx) => {
      const c = await loadContract(tx, id);
      if (!["draft", "diagnosing"].includes(c.status)) throw conflict(`contract is ${c.status}; it can no longer be edited`);
      const [u] = await tx.update(schema.outcomeContracts).set({ title: b.title ?? c.title, businessContext: b.business_context ?? c.businessContext, audienceSize: b.audience_size ?? c.audienceSize, updatedAt: new Date() }).where(eq(schema.outcomeContracts.id, id)).returning();
      await this.tdb.audit(tx, ctx, "contract.update", "contract", id, b);
      return u;
    });
  }

  // ------------------------------------------------------------------ diagnosis interview
  @Post(":id/diagnosis/start")
  @Can("diagnosis:run")
  @ApiOperation({ summary: "Start (or restart) the performance-gap diagnosis interview" })
  async startDiagnosis(@Ctx() ctx: RequestContext, @Param("id", ParseUUIDPipe) id: string) {
    const ai = this.tdb.ai(ctx);
    return this.tdb.run(ctx, async (tx) => {
      const c = await loadContract(tx, id);
      if (!["draft", "diagnosing", "proposed"].includes(c.status)) throw conflict(`contract is ${c.status}`);
      await tx.update(schema.diagnosisSessions).set({ status: "abandoned" }).where(and(eq(schema.diagnosisSessions.contractId, id), eq(schema.diagnosisSessions.status, "active")));
      const q = ai.firstQuestion();
      const [s] = await tx.insert(schema.diagnosisSessions).values({ tenantId: ctx.tenantId, contractId: id, provider: ai.mode, bemState: emptyBemState(), currentQuestion: q, createdBy: ctx.userId }).returning();
      await tx.update(schema.outcomeContracts).set({ status: "diagnosing", updatedAt: new Date() }).where(eq(schema.outcomeContracts.id, id));
      await this.tdb.audit(tx, ctx, "diagnosis.start", "contract", id, { session: s!.id, provider: ai.mode });
      return { session: s, question: q, provider: ai.mode, isDemo: ai.isDemo };
    });
  }

  @Post(":id/diagnosis/answer")
  @Can("diagnosis:run")
  @ApiOperation({ summary: "Answer the current diagnosis question; returns the next question or the outcome" })
  @ApiBody({ schema: z.toJSONSchema(AnswerBody) as object })
  async answer(@Ctx() ctx: RequestContext, @Param("id", ParseUUIDPipe) id: string, @Body() body: unknown) {
    const b = parse(AnswerBody, body);
    const ai = this.tdb.ai(ctx);
    // Read state, then call the model OUTSIDE a transaction (calls can be slow), then write.
    const { c, session, turns, behaviors } = await this.tdb.run(ctx, async (tx) => {
      const c = await loadContract(tx, id);
      const [session] = await tx.select().from(schema.diagnosisSessions).where(and(eq(schema.diagnosisSessions.contractId, id), eq(schema.diagnosisSessions.status, "active")));
      if (!session) throw conflict("no active diagnosis session — start one first");
      const turns = await tx.select().from(schema.diagnosisTurns).where(eq(schema.diagnosisTurns.sessionId, session.id)).orderBy(asc(schema.diagnosisTurns.seq));
      const behaviors = (await tx.select().from(schema.targetBehaviors).where(eq(schema.targetBehaviors.contractId, id))).map((x) => x.description);
      return { c, session, turns, behaviors };
    });
    const question = session.currentQuestion as AskedQuestion;
    if (question.options.length && b.option_index !== undefined && b.option_index >= question.options.length) throw conflict("option_index out of range");
    const answerText = b.answer || (b.option_index !== undefined ? question.options[b.option_index] ?? "" : "");
    if (!answerText) throw conflict("provide an answer or choose an option");

    const r = await ai.diagnosisTurn({
      problem: renderProblem(c, behaviors),
      history: turns.map((t) => ({ question: t.question as AskedQuestion, answer: t.answer })),
      state: session.bemState as BemState,
      question, answer: answerText, optionIndex: b.option_index,
    });

    return this.tdb.run(ctx, async (tx) => {
      await tx.insert(schema.diagnosisTurns).values({ tenantId: ctx.tenantId, sessionId: session.id, seq: turns.length + 1, question, answer: answerText, optionIndex: b.option_index, stateAfter: r.state, aiRunId: r.runId });
      await tx.update(schema.diagnosisSessions).set({
        bemState: r.state, currentQuestion: r.next, ...(r.done ? { status: "complete", outcome: r.outcome, completedAt: new Date() } : {}),
      }).where(eq(schema.diagnosisSessions.id, session.id));
      if (r.done) {
        await tx.update(schema.outcomeContracts).set({ diagnosisSummary: r.outcome, recommendedIntervention: r.outcome!.recommendation, updatedAt: new Date() }).where(eq(schema.outcomeContracts.id, id));
        await this.tdb.audit(tx, ctx, "diagnosis.complete", "contract", id, { training_is_fix: r.outcome!.training_is_fix, primary_cause: r.outcome!.primary_cause });
      }
      return { state: r.state, next: r.next, done: r.done, outcome: r.outcome };
    });
  }

  @Post(":id/propose")
  @Can("contract:propose")
  @ApiOperation({ summary: "Submit the contract for sign-off (requires a completed diagnosis that recommends training)" })
  propose(@Ctx() ctx: RequestContext, @Param("id", ParseUUIDPipe) id: string) {
    return this.tdb.run(ctx, async (tx) => {
      const c = await loadContract(tx, id);
      if (c.status !== "diagnosing") throw conflict(`contract is ${c.status}`);
      const outcome = c.diagnosisSummary as DiagnosisOutcome | null;
      if (!outcome) throw conflict("complete the diagnosis before proposing");
      if (!outcome.training_is_fix) throw conflict("the diagnosis does not recommend training; close the contract with the non-training recommendation instead");
      await tx.update(schema.outcomeContracts).set({ status: "proposed", updatedAt: new Date() }).where(eq(schema.outcomeContracts.id, id));
      const [a] = await tx.insert(schema.approvals).values({ tenantId: ctx.tenantId, subjectType: "contract", subjectId: id, requestedBy: ctx.userId, payload: { title: c.title } }).returning();
      await this.tdb.audit(tx, ctx, "contract.propose", "contract", id, { approval: a!.id });
      return a;
    });
  }

  @Post(":id/close-not-training")
  @Can("contract:propose")
  @ApiOperation({ summary: "Close the contract with the diagnosis's non-training recommendation (the Honesty Engine outcome)" })
  closeNotTraining(@Ctx() ctx: RequestContext, @Param("id", ParseUUIDPipe) id: string) {
    return this.tdb.run(ctx, async (tx) => {
      const c = await loadContract(tx, id);
      const outcome = c.diagnosisSummary as DiagnosisOutcome | null;
      if (!outcome || outcome.training_is_fix) throw conflict("only available when the completed diagnosis recommends a non-training intervention");
      const [u] = await tx.update(schema.outcomeContracts).set({ status: "not_training", updatedAt: new Date() }).where(eq(schema.outcomeContracts.id, id)).returning();
      await this.tdb.audit(tx, ctx, "contract.close_not_training", "contract", id, { recommendation: outcome.recommendation });
      return u;
    });
  }
}
