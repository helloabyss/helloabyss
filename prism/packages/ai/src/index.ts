export * from "./types";
export * from "./diagnosis";
export * from "./prompts";
export * from "./claude";
export * from "./deterministic";
export * from "./autofix";
export * from "./service";

import { AiService, type AiMode } from "./service";
import type { AiRunLogger } from "./types";

/**
 * Picks the provider. `auto` uses Claude when ANTHROPIC_API_KEY or
 * ANTHROPIC_AUTH_TOKEN is set, otherwise the deterministic offline provider.
 */
export function createAiService(logger: AiRunLogger, setting = process.env.PRISM_AI_PROVIDER ?? "auto"): AiService {
  const hasCreds = !!(process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN);
  const mode: AiMode = setting === "claude" ? "claude" : setting === "deterministic" ? "deterministic" : hasCreds ? "claude" : "deterministic";
  return new AiService({ mode, logger });
}
