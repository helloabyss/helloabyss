/**
 * Deterministic offline provider.
 *
 * Used when no Anthropic credentials are configured (and in tests). It does
 * NOT pretend to be intelligent: generated assets are structurally correct
 * scaffolds with explicit "[SME to supply …]" placeholders, and the UI labels
 * everything it produces as coming from the offline demo provider.
 */
import type { BloomLevel, GenomeContent, GenomeNode, NodeKind } from "@prism/genome-schema";
import type { Assessment, AssessmentItem, MicroLesson } from "@prism/pedagogy-engine";

export const DETERMINISTIC_MODEL = "deterministic-v1";

const slug = (s: string) =>
  s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 48) || "node";

const HALF_LIFE: Record<NodeKind, number> = { concept: 60, procedure: 30, decision: 21, soft_skill: 45 };
const DIFFICULTY: Record<BloomLevel, number> = { remember: 0.2, understand: 0.3, apply: 0.5, analyze: 0.6, evaluate: 0.7, create: 0.8 };

export interface ContractBrief {
  kpi_name: string;
  audience: string;
  behaviors: string[];
}

export function draftGenomeDeterministic(c: ContractBrief): GenomeContent {
  const nodes: GenomeNode[] = [];
  const edges: GenomeContent["edges"] = [];
  const mk = (stable_id: string, kind: NodeKind, title: string, bloom: BloomLevel, description: string): GenomeNode => ({
    stable_id, kind, title, description, bloom_level: bloom, difficulty: DIFFICULTY[bloom],
    decay_half_life_days: HALF_LIFE[kind], decay_source: "default_heuristic", critical: false, tags: [],
  });
  c.behaviors.forEach((b, i) => {
    const s = slug(b).slice(0, 40) + (c.behaviors.filter((x) => slug(x) === slug(b)).length > 1 ? `-${i}` : "");
    nodes.push(mk(`${s}-why`, "concept", `Why it matters: ${b}`.slice(0, 160), "understand", `[SME to supply] The reasons and risks behind "${b}".`));
    nodes.push(mk(s, "procedure", b.slice(0, 160), "apply", `[SME to supply] The steps to ${b.toLowerCase()}.`));
    nodes.push(mk(`${s}-judgement`, "decision", `Judging when and how to: ${b}`.slice(0, 160), "evaluate", `[SME to supply] The cues that tell a performer how to apply "${b}" in varied situations.`));
    edges.push({ from: `${s}-why`, to: s, kind: "prerequisite" }, { from: s, to: `${s}-judgement`, kind: "prerequisite" });
  });
  return { format_version: "0.1", role: c.audience, nodes, edges };
}

const VERB: Record<NodeKind, string> = { concept: "Explain", procedure: "Perform", decision: "Decide", soft_skill: "Demonstrate" };

export interface NodeBrief {
  stable_id: string;
  kind: NodeKind;
  title: string;
  description: string;
  bloom_level: BloomLevel;
  decay_half_life_days: number;
}

export function reviewDays(halfLife: number): number[] {
  const first = Math.max(1, Math.min(halfLife, Math.round(halfLife / 7)));
  const second = Math.max(first + 1, Math.round(halfLife / 2));
  const third = Math.max(second + 1, Math.round(halfLife * 1.2));
  return [first, second, third];
}

function scaffoldItem(n: NodeBrief, id: string, bloom: BloomLevel): AssessmentItem {
  return {
    id, node_id: n.stable_id, bloom_level: bloom,
    stem: `[SME to supply a realistic scenario] A colleague is about to ${n.title.toLowerCase()}. What should they do first?`,
    options: [
      { text: "[SME: the correct first action]", correct: true, feedback: "[SME: explain why this is right and what it prevents, in one or two sentences.]" },
      { text: "[SME: a common mistake]", correct: false, feedback: "[SME: explain why this mistake is risky and what to do instead, in one or two sentences.]" },
      { text: "[SME: a plausible shortcut]", correct: false, feedback: "[SME: explain why the shortcut fails and what the safe action is, in one or two sentences.]" },
    ],
  };
}

export function generateLessonDeterministic(n: NodeBrief): MicroLesson {
  const procedural = n.kind === "procedure" || n.kind === "decision";
  const blocks: MicroLesson["blocks"] = [
    { type: "text", heading: `About ${n.title}`, body: `${n.title}. ${n.description}` },
    { type: "retrieval", prompt: `In one sentence, why does ${n.title.toLowerCase()} matter on the job?`, model_answer: "[SME to supply a model answer.]" },
  ];
  if (procedural) {
    blocks.push(
      { type: "worked_example", title: `${n.title}: worked example`, steps: ["[SME: step 1]", "[SME: step 2]", "[SME: step 3]", "[SME: step 4]"] },
      { type: "faded_example", title: `${n.title}: your turn`, steps: [{ text: "[SME: step 1]", blank: false }, { text: "[SME: step 2]", blank: true }, { text: "[SME: step 3]", blank: true }, { text: "[SME: step 4]", blank: false }] },
    );
  }
  blocks.push({ type: "question", item: scaffoldItem(n, `${n.stable_id}-q1`, procedural ? n.bloom_level : "understand") });
  blocks.push({ type: "summary", points: [`[SME: the one thing to remember about ${n.title.toLowerCase()}]`] });
  return {
    kind: "micro_lesson",
    title: n.title,
    node_ids: [n.stable_id],
    objectives: [{ text: `${VERB[n.kind]} ${n.title.charAt(0).toLowerCase()}${n.title.slice(1)}`, bloom_level: n.bloom_level }],
    blocks,
    reinforcement: { review_days: reviewDays(n.decay_half_life_days) },
  };
}

export function generateAssessmentDeterministic(title: string, nodes: NodeBrief[]): Assessment {
  return {
    kind: "assessment",
    title,
    node_ids: nodes.map((n) => n.stable_id),
    objectives: nodes.map((n) => ({ text: `${VERB[n.kind]} ${n.title.charAt(0).toLowerCase()}${n.title.slice(1)}`, bloom_level: n.bloom_level })),
    items: nodes.map((n, i) => scaffoldItem(n, `a${i + 1}`, n.bloom_level)),
    pass_mark: 0.8,
  };
}
