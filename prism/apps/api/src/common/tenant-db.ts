import { Inject, Injectable } from "@nestjs/common";
import { withTenant, schema, type Db, type Tx } from "@prism/db";
import { createAiService, type AiRunRecord, type AiService } from "@prism/ai";
import type { RequestContext } from "./context";
import { DB, CONFIG, type AppConfig } from "./tokens";

/** All tenant data access goes through here, so every query runs under RLS. */
@Injectable()
export class TenantDb {
  constructor(@Inject(DB) readonly db: Db, @Inject(CONFIG) private config: AppConfig) {}

  run<T>(ctx: Pick<RequestContext, "tenantId">, fn: (tx: Tx) => Promise<T>): Promise<T> {
    return withTenant(this.db, ctx.tenantId, fn);
  }

  /** Appends to the immutable audit log inside the caller's transaction. */
  async audit(tx: Tx, ctx: Pick<RequestContext, "tenantId" | "userId">, action: string, subjectType: string, subjectId: string | null, details: Record<string, unknown> = {}) {
    await tx.insert(schema.auditLog).values({ tenantId: ctx.tenantId, actorId: ctx.userId, action, subjectType, subjectId, details });
  }

  /** AI service whose every call is written to ai_runs for this tenant. */
  ai(ctx: Pick<RequestContext, "tenantId" | "userId">): AiService {
    return createAiService(async (run: AiRunRecord) => {
      const [row] = await this.run(ctx, (tx) =>
        tx.insert(schema.aiRuns).values({
          tenantId: ctx.tenantId, task: run.task, taskClass: run.task_class, promptId: run.prompt_id, promptVersion: run.prompt_version,
          provider: run.provider, model: run.model, inputHash: run.input_hash, input: run.input as object, output: run.output as object,
          inputTokens: run.input_tokens, outputTokens: run.output_tokens, latencyMs: run.latency_ms, status: run.status, error: run.error ?? null,
          createdBy: ctx.userId,
        }).returning({ id: schema.aiRuns.id }),
      );
      return row!.id;
    }, this.config.aiProvider);
  }
}
