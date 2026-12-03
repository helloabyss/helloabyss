export type TaskClass = "reasoning" | "generation" | "judge";

export interface AiRunRecord {
  task: string;
  task_class: TaskClass;
  prompt_id: string;
  prompt_version: number;
  provider: "claude" | "deterministic";
  model: string;
  input_hash: string;
  input: unknown;
  output: unknown;
  input_tokens: number | null;
  output_tokens: number | null;
  latency_ms: number;
  status: "ok" | "error" | "refused";
  error?: string;
}

/** Persists one AI call; returns the stored id. Injected by the API (writes ai_runs). */
export type AiRunLogger = (run: AiRunRecord) => Promise<string>;

export interface AiResult<T> {
  data: T;
  runId: string;
  provider: "claude" | "deterministic";
  model: string;
}
