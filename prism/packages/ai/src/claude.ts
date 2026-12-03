import Anthropic from "@anthropic-ai/sdk";
import type { z } from "zod";
import { outputSchema } from "./schema";
import type { TaskClass } from "./types";

/**
 * Model routing by task class. Reasoning-heavy, high-stakes work (the
 * diagnosis interview, genome drafting) goes to Opus; high-volume content
 * generation and rule judging go to Haiku.
 */
export const CLAUDE_MODELS: Record<TaskClass, string> = {
  reasoning: "claude-opus-5-5",
  generation: "claude-haiku-5-5",
  judge: "claude-haiku-5-5",
};

/** Models that accept the server-side refusal fallback parameter. */
const SUPPORTS_FALLBACK = new Set(["claude-opus-5-5"]);

export class ClaudeRefusalError extends Error {
  constructor(public category: string | null) {
    super(`Claude declined the request${category ? ` (${category})` : ""}`);
  }
}
export class ClaudeOutputError extends Error {}

export interface ClaudeCallResult<T> {
  data: T;
  model: string;
  input_tokens: number;
  output_tokens: number;
}

export class ClaudeClient {
  private client: Anthropic;
  constructor(opts: { apiKey?: string } = {}) {
    this.client = new Anthropic(opts.apiKey ? { apiKey: opts.apiKey } : {});
  }

  async json<T>(args: {
    taskClass: TaskClass;
    system: string;
    user: string;
    schema: z.ZodType<T>;
    effort?: "low" | "medium" | "high";
    maxTokens?: number;
  }): Promise<ClaudeCallResult<T>> {
    const model = CLAUDE_MODELS[args.taskClass];
    const stream = this.client.beta.messages.stream({
      model,
      max_tokens: args.maxTokens ?? 32000,
      system: args.system,
      messages: [{ role: "user", content: args.user }],
      thinking: { type: "adaptive" },
      output_config: {
        effort: args.effort ?? (args.taskClass === "reasoning" ? "high" : "medium"),
        format: { type: "json_schema", schema: outputSchema(args.schema) },
      },
      ...(SUPPORTS_FALLBACK.has(model) ? { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" as const } : {}),
    });
    const msg = await stream.finalMessage();

    if (msg.stop_reason === "refusal") {
      throw new ClaudeRefusalError(msg.stop_details?.category ?? null);
    }
    if (msg.stop_reason === "max_tokens") throw new ClaudeOutputError("response truncated at max_tokens");
    const text = msg.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("");
    let raw: unknown;
    try {
      raw = JSON.parse(text);
    } catch {
      throw new ClaudeOutputError("response was not valid JSON");
    }
    const parsed = args.schema.safeParse(raw);
    if (!parsed.success) {
      throw new ClaudeOutputError(`response failed validation: ${parsed.error.issues.slice(0, 3).map((i) => `${i.path.join(".")}: ${i.message}`).join("; ")}`);
    }
    return { data: parsed.data, model: msg.model, input_tokens: msg.usage.input_tokens, output_tokens: msg.usage.output_tokens };
  }
}
