import { createHash } from "node:crypto";
import { z } from "zod";
import { GenomeContent, NodeKind, BloomLevel } from "@prism/genome-schema";
import { topoSort } from "@prism/genome-vcs";
import {
  Assessment, LearningAsset, MicroLesson, scoreAsset, scoreAssetWithJudges,
  type HouseStyle, type Judge, type NodeInfo, type PedagogyReport, type RuleId,
} from "@prism/pedagogy-engine";
import { ClaudeClient } from "./claude";
import { structuralAutofix } from "./autofix";
import {
  DETERMINISTIC_MODEL, draftGenomeDeterministic, generateAssessmentDeterministic, generateLessonDeterministic,
  type ContractBrief, type NodeBrief,
} from "./deterministic";
import {
  applyScores, BemCell, CELL_LABELS, decide, isComplete, nextQuestion, QUESTION_BANK,
  type BemState, type DiagnosisOutcome, type DiagnosisQuestion,
} from "./diagnosis";
import { PROMPTS, type PromptDef } from "./prompts";
import type { AiResult, AiRunLogger, TaskClass } from "./types";

export type AiMode = "claude" | "deterministic";

export interface AiServiceOptions {
  mode: AiMode;
  logger: AiRunLogger;
  apiKey?: string;
}

const hash = (v: unknown) => createHash("sha256").update(JSON.stringify(v)).digest("hex");

/** A question as shown to the user — bank questions carry options; model-written ones may not. */
export interface AskedQuestion {
  id: string;
  cell: BemCell;
  text: string;
  why: string;
  options: string[];
}
const toAsked = (q: DiagnosisQuestion): AskedQuestion => ({ id: q.id, cell: q.cell, text: q.text, why: q.why, options: q.options.map((o) => o.label) });

export interface DiagnosisTurnInput {
  problem: string; // KPI, baseline, target, audience — rendered by caller
  history: { question: AskedQuestion; answer: string }[];
  state: BemState;
  question: AskedQuestion;
  answer: string;
  optionIndex?: number;
}
export interface DiagnosisTurnOutput {
  state: BemState;
  next: AskedQuestion | null;
  done: boolean;
  outcome: DiagnosisOutcome | null;
  runId: string;
}

const DiagnosisTurnSchema = z.object({
  cell_updates: z.array(z.object({ cell: BemCell, score: z.number().min(0).max(1), rationale: z.string() })),
  next_question: z.object({ cell: BemCell, text: z.string(), why: z.string() }).nullable(),
  done: z.boolean(),
});

const GenomeDraftSchema = z.object({
  role: z.string(),
  nodes: z.array(z.object({
    stable_id: z.string(), kind: NodeKind, title: z.string(), description: z.string(), bloom_level: BloomLevel,
    difficulty: z.number(), decay_half_life_days: z.number(), critical: z.boolean(),
  })),
  edges: z.array(z.object({ from: z.string(), to: z.string() })),
});

const JudgeSchema = z.object({ score: z.number().min(0).max(1), evidence: z.array(z.string()) });

export class AiService {
  readonly mode: AiMode;
  private logger: AiRunLogger;
  private claude?: ClaudeClient;

  constructor(opts: AiServiceOptions) {
    this.mode = opts.mode;
    this.logger = opts.logger;
    if (opts.mode === "claude") this.claude = new ClaudeClient({ apiKey: opts.apiKey });
  }

  get isDemo() {
    return this.mode === "deterministic";
  }

  /** Runs one task through the chosen provider and records it in the audit log. */
  private async run<T>(task: string, taskClass: TaskClass, prompt: PromptDef, input: unknown, impl: {
    claude: (c: ClaudeClient) => Promise<{ data: T; model: string; input_tokens: number; output_tokens: number }>;
    deterministic: () => T;
  }): Promise<AiResult<T>> {
    const started = Date.now();
    const base = { task, task_class: taskClass, prompt_id: prompt.id, prompt_version: prompt.version, input_hash: hash(input), input };
    if (this.mode === "deterministic") {
      const data = impl.deterministic();
      const runId = await this.logger({ ...base, provider: "deterministic", model: DETERMINISTIC_MODEL, output: data, input_tokens: null, output_tokens: null, latency_ms: Date.now() - started, status: "ok" });
      return { data, runId, provider: "deterministic", model: DETERMINISTIC_MODEL };
    }
    try {
      const r = await impl.claude(this.claude!);
      const runId = await this.logger({ ...base, provider: "claude", model: r.model, output: r.data, input_tokens: r.input_tokens, output_tokens: r.output_tokens, latency_ms: Date.now() - started, status: "ok" });
      return { data: r.data, runId, provider: "claude", model: r.model };
    } catch (err) {
      const refused = err instanceof Error && err.name === "ClaudeRefusalError";
      await this.logger({ ...base, provider: "claude", model: "unknown", output: null, input_tokens: null, output_tokens: null, latency_ms: Date.now() - started, status: refused ? "refused" : "error", error: String(err) });
      throw err;
    }
  }

  // ------------------------------------------------------------- diagnosis
  firstQuestion(): AskedQuestion {
    return toAsked(QUESTION_BANK[0]!);
  }

  async diagnosisTurn(i: DiagnosisTurnInput): Promise<DiagnosisTurnOutput> {
    const askedIds = [...i.history.map((h) => h.question.id), i.question.id];
    const bankQ = QUESTION_BANK.find((q) => q.id === i.question.id);
    const option = bankQ && i.optionIndex !== undefined ? bankQ.options[i.optionIndex] : undefined;

    const res = await this.run("diagnosis.turn", "reasoning", PROMPTS.diagnosisTurn, { ...i, state: i.state }, {
      deterministic: () => {
        if (!option) {
          return { cell_updates: [], next_question: null, done: false };
        }
        return {
          cell_updates: Object.entries(option.scores).map(([cell, score]) => ({ cell: cell as BemCell, score: score!, rationale: `Answered "${option.label}" to: ${i.question.text}` })),
          next_question: null,
          done: false,
        };
      },
      claude: (c) =>
        c.json({
          taskClass: "reasoning",
          system: PROMPTS.diagnosisTurn.system,
          schema: DiagnosisTurnSchema,
          user: [
            `<problem>\n${i.problem}\n</problem>`,
            `<conversation>\n${i.history.map((h) => `Q (${h.question.cell}): ${h.question.text}\nA: ${h.answer}`).join("\n\n") || "(none yet)"}\n</conversation>`,
            `<current_scores>\n${JSON.stringify(Object.fromEntries(Object.entries(i.state).map(([k, v]) => [k, { score: v.score, evidence: v.evidence }])))}\n</current_scores>`,
            `<latest>\nQ (${i.question.cell}): ${i.question.text}\nA: ${option ? `[selected] ${option.label}. ` : ""}${i.answer}\n</latest>`,
            `Questions already asked (ids): ${askedIds.join(", ")}. Unasked bank questions you may reuse verbatim:\n${QUESTION_BANK.filter((q) => !askedIds.includes(q.id)).map((q) => `- [${q.cell}] ${q.text}`).join("\n")}`,
          ].join("\n\n"),
        }),
    });

    let state = i.state;
    for (const u of res.data.cell_updates) state = applyScores(state, { [u.cell]: u.score }, u.rationale);

    let next: AskedQuestion | null = null;
    const asked = askedIds.length;
    let done = isComplete(state, asked);
    if (this.mode === "deterministic" && !option) {
      // No option chosen: re-ask the same question (free text alone is not scored offline).
      return { state, next: i.question, done: false, outcome: null, runId: res.runId };
    }
    if (this.mode === "claude" && res.data.done && asked >= 4) done = true;
    if (!done) {
      if (this.mode === "claude" && res.data.next_question) {
        const nq = res.data.next_question;
        const matched = QUESTION_BANK.find((q) => q.text === nq.text && !askedIds.includes(q.id));
        next = matched ? toAsked(matched) : { id: `ai.${asked + 1}`, cell: nq.cell, text: nq.text, why: nq.why, options: [] };
      } else {
        const q = nextQuestion(state, askedIds);
        next = q ? toAsked(q) : null;
      }
      if (!next) done = true;
    }
    return { state, next: done ? null : next, done, outcome: done ? decide(state) : null, runId: res.runId };
  }

  // ------------------------------------------------------------- genome
  async draftGenome(c: ContractBrief & { problem: string }): Promise<AiResult<GenomeContent>> {
    return this.run("genome.draft", "reasoning", PROMPTS.draftGenome, c, {
      deterministic: () => draftGenomeDeterministic(c),
      claude: async (cl) => {
        const r = await cl.json({
          taskClass: "reasoning",
          system: PROMPTS.draftGenome.system,
          schema: GenomeDraftSchema,
          user: `<outcome_contract>\n${c.problem}\nAudience: ${c.audience}\nTarget behaviours:\n${c.behaviors.map((b) => `- ${b}`).join("\n")}\n</outcome_contract>`,
        });
        const g = GenomeContent.parse({
          format_version: "0.1",
          role: r.data.role,
          nodes: r.data.nodes.map((n) => ({
            ...n,
            stable_id: n.stable_id.toLowerCase().replace(/[^a-z0-9_-]/g, "-"),
            difficulty: Math.min(1, Math.max(0, n.difficulty)),
            decay_half_life_days: Math.min(3650, Math.max(1, Math.round(n.decay_half_life_days))),
            decay_source: "default_heuristic",
          })),
          edges: r.data.edges.map((e) => ({ ...e, kind: "prerequisite" })),
        });
        if (!topoSort(g).ok) throw new Error("model drafted a cyclic genome");
        return { ...r, data: g };
      },
    });
  }

  // ------------------------------------------------------------- assets
  async generateLesson(node: NodeBrief, ctx: { contract: string; neighbours: string[]; style: HouseStyle }): Promise<AiResult<MicroLesson>> {
    return this.run("asset.lesson", "generation", PROMPTS.generateLesson, { node, ctx }, {
      deterministic: () => generateLessonDeterministic(node),
      claude: async (cl) => {
        const r = await cl.json({
          taskClass: "generation",
          system: PROMPTS.generateLesson.system,
          schema: MicroLesson,
          user: [
            `<context>\n${ctx.contract}\nRelated competencies: ${ctx.neighbours.join("; ") || "none"}\n</context>`,
            `<node>\n${JSON.stringify(node)}\n</node>`,
            `<house_style>\nReading grade max: ${ctx.style.reading_grade_max}. Segment word max: ${ctx.style.segment_word_max}. Lesson word max: ${ctx.style.lesson_word_max}. Feedback min words: ${ctx.style.feedback_min_words}.\n</house_style>`,
            `Set kind="micro_lesson" and node_ids=["${node.stable_id}"]. Every question item's node_id is "${node.stable_id}".`,
          ].join("\n\n"),
        });
        return { ...r, data: { ...r.data, node_ids: [node.stable_id] } };
      },
    });
  }

  async generateAssessment(title: string, nodes: NodeBrief[], ctx: { contract: string; style: HouseStyle }): Promise<AiResult<Assessment>> {
    return this.run("asset.assessment", "generation", PROMPTS.generateAssessment, { title, nodes }, {
      deterministic: () => generateAssessmentDeterministic(title, nodes),
      claude: (cl) =>
        cl.json({
          taskClass: "generation",
          system: PROMPTS.generateAssessment.system,
          schema: Assessment,
          user: `<context>\n${ctx.contract}\n</context>\n<nodes>\n${JSON.stringify(nodes)}\n</nodes>\nTitle: ${title}. kind="assessment". One or two items per node; each item's node_id must be one of the node stable_ids. Reading grade max ${ctx.style.reading_grade_max}.`,
        }),
    });
  }

  /** Model revision (Claude) or structural autofix (offline). */
  async reviseAsset(asset: LearningAsset, report: PedagogyReport, halfLives: number[]): Promise<AiResult<LearningAsset> & { applied: string[] }> {
    const failures = report.results.filter((r) => r.applicable && !r.passed);
    let applied: string[] = [];
    const res = await this.run("asset.revise", "generation", PROMPTS.reviseAsset, { asset, failures }, {
      deterministic: () => {
        const r = structuralAutofix(asset, report, halfLives);
        applied = r.applied;
        return r.asset;
      },
      claude: async (cl) => {
        const schema = asset.kind === "micro_lesson" ? MicroLesson : Assessment;
        const r = await cl.json({
          taskClass: "generation",
          system: PROMPTS.reviseAsset.system,
          schema: schema as z.ZodType<LearningAsset>,
          user: `<asset>\n${JSON.stringify(asset)}\n</asset>\n<failures>\n${failures.map((f) => `${f.rule_id} ${f.name}: ${f.evidence.join(" ")} Fixes: ${f.fixes.map((x) => x.message).join(" ")}`).join("\n")}\n</failures>`,
        });
        applied = failures.map((f) => `model revision for ${f.rule_id}`);
        return r;
      },
    });
    return { ...res, applied };
  }

  /** Model judges for rules where heuristics are weakest. Offline mode has none. */
  judges(): Partial<Record<RuleId, Judge>> {
    if (this.mode !== "claude") return {};
    const make = (id: RuleId): Judge => async (asset, rule, heuristic) => {
      const r = await this.run(`pedagogy.judge.${id}`, "judge", PROMPTS.judgeRule, { asset, rule: rule.id }, {
        deterministic: () => ({ score: 1, evidence: [] }),
        claude: (cl) =>
          cl.json({
            taskClass: "judge",
            system: PROMPTS.judgeRule.system,
            schema: JudgeSchema,
            user: `<principle id="${rule.id}" name="${rule.name}">\n${rule.principle}\n${rule.explanation}\n</principle>\n<heuristic_result score="${heuristic.score}">\n${heuristic.evidence.join("\n") || "no issues found"}\n</heuristic_result>\n<asset>\n${JSON.stringify(asset)}\n</asset>`,
          }),
      });
      return r.data;
    };
    return { P2: make("P2"), P4: make("P4"), P7: make("P7") };
  }

  /** Generate → score → auto-revise (≤ maxRounds) loop. */
  async scoreAndRevise(
    asset: LearningAsset,
    opts: { nodes: Record<string, NodeInfo>; style: HouseStyle; maxRounds?: number },
  ): Promise<{ asset: LearningAsset; report: PedagogyReport; rounds: number; history: { report: PedagogyReport; applied: string[] }[] }> {
    const score = (a: LearningAsset) =>
      this.mode === "claude" ? scoreAssetWithJudges(a, this.judges(), opts) : Promise.resolve(scoreAsset(a, opts));
    let current = asset;
    let report = await score(current);
    const history: { report: PedagogyReport; applied: string[] }[] = [];
    let rounds = 0;
    const halfLives = current.node_ids.map((id) => opts.nodes[id]?.decay_half_life_days).filter((x): x is number => !!x);
    while (!report.passed && rounds < (opts.maxRounds ?? 2)) {
      const rev = await this.reviseAsset(current, report, halfLives);
      history.push({ report, applied: rev.applied });
      rounds++;
      if (!rev.applied.length) break; // nothing more can be fixed automatically
      current = rev.data;
      report = await score(current);
    }
    return { asset: current, report, rounds, history };
  }
}

export { CELL_LABELS };
