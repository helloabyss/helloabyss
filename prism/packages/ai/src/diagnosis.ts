/**
 * Performance-gap diagnosis — the "Honesty Engine".
 *
 * Structure: Gilbert's Behavior Engineering Model (Gilbert, T. F. (1978).
 * Human Competence: Engineering Worthy Performance. McGraw-Hill), six cells:
 *   environment — information, resources, incentives
 *   individual  — knowledge, capacity, motives
 * Questions follow Mager & Pipe's performance analysis (Mager, R. F., &
 * Pipe, P. (1997). Analyzing Performance Problems, 3rd ed. CEP Press), e.g.
 * "could they do it if their life depended on it?".
 *
 * Division of labour: the model (or the deterministic option table) SCORES
 * each cell; a fixed, inspectable rule below DECIDES whether training is the
 * fix. That keeps the most consequential output auditable.
 */
import { z } from "zod";

export const BEM_CELLS = ["information", "resources", "incentives", "knowledge", "capacity", "motives"] as const;
export const BemCell = z.enum(BEM_CELLS);
export type BemCell = z.infer<typeof BemCell>;

export const CELL_LABELS: Record<BemCell, string> = {
  information: "Expectations & feedback",
  resources: "Tools, time & process",
  incentives: "Consequences & incentives",
  knowledge: "Knowledge & skill",
  capacity: "Capacity & selection",
  motives: "Motives",
};

export interface CellState {
  /** 0–1: how strongly this cell contributes to the gap. */
  score: number;
  /** Number of answers that informed this cell. */
  evidence: number;
  rationale: string[];
}
export type BemState = Record<BemCell, CellState>;

export const emptyBemState = (): BemState =>
  Object.fromEntries(BEM_CELLS.map((c) => [c, { score: 0.5, evidence: 0, rationale: [] }])) as unknown as BemState;

export interface QuestionOption {
  label: string;
  /** Scores this option implies, per cell (0–1). */
  scores: Partial<Record<BemCell, number>>;
}
export interface DiagnosisQuestion {
  id: string;
  cell: BemCell;
  text: string;
  why: string;
  options: QuestionOption[];
}

export const QUESTION_BANK: DiagnosisQuestion[] = [
  {
    id: "knowledge.gun_to_head",
    cell: "knowledge",
    text: "If their job depended on it, could most performers do the task correctly today?",
    why: "Mager & Pipe's key test: if people can already do it, the gap is not a skill deficiency and training will not fix it.",
    options: [
      { label: "Yes — they know how, they just don't do it consistently", scores: { knowledge: 0.1, incentives: 0.6, information: 0.55 } },
      { label: "Some could, many couldn't", scores: { knowledge: 0.65 } },
      { label: "No — most could not do it correctly", scores: { knowledge: 0.9 } },
    ],
  },
  {
    id: "information.standards",
    cell: "information",
    text: "Do performers know exactly what good performance looks like, and get timely feedback on how they are doing?",
    why: "Gilbert found missing expectations and feedback to be among the most common — and cheapest to fix — causes of poor performance.",
    options: [
      { label: "Yes — clear standards and regular, specific feedback", scores: { information: 0.1 } },
      { label: "Standards exist, but feedback is rare or vague", scores: { information: 0.6 } },
      { label: "No clear standard is communicated", scores: { information: 0.9 } },
    ],
  },
  {
    id: "resources.tools",
    cell: "resources",
    text: "Do performers have the tools, time, equipment and workable processes to perform as required?",
    why: "If the environment prevents good performance, training people harder will not help.",
    options: [
      { label: "Yes — nothing in the environment gets in the way", scores: { resources: 0.1 } },
      { label: "Partly — time pressure or awkward processes get in the way", scores: { resources: 0.6 } },
      { label: "No — tools or equipment are missing, faulty or unsuitable", scores: { resources: 0.9 } },
    ],
  },
  {
    id: "incentives.consequences",
    cell: "incentives",
    text: "What happens to someone who does it right versus wrong? Is the correct behaviour rewarded — or at least not punished?",
    why: "When the wrong behaviour is faster, easier or rewarded (e.g. by on-time targets), people choose it regardless of training.",
    options: [
      { label: "Doing it right is recognised; doing it wrong has consequences", scores: { incentives: 0.1 } },
      { label: "Nothing much happens either way", scores: { incentives: 0.5 } },
      { label: "Doing it right costs them (slower, missed targets, ridicule)", scores: { incentives: 0.9 } },
    ],
  },
  {
    id: "knowledge.practice",
    cell: "knowledge",
    text: "Is the task done often enough for people to stay practised, or is it rare / new?",
    why: "Skills that are rarely used decay; practice and spaced reinforcement are the remedy.",
    options: [
      { label: "Frequent and familiar", scores: { knowledge: 0.2 } },
      { label: "Occasional, or recently changed", scores: { knowledge: 0.6 } },
      { label: "Rare, new, or done under unusual conditions", scores: { knowledge: 0.85 } },
    ],
  },
  {
    id: "capacity.fit",
    cell: "capacity",
    text: "Do performers have the physical and mental capacity the task demands (and was this considered when selecting them)?",
    why: "Capacity gaps are addressed through selection, job design or accommodation — not training.",
    options: [
      { label: "Yes", scores: { capacity: 0.1 } },
      { label: "Mostly, with some exceptions", scores: { capacity: 0.4 } },
      { label: "No — demands exceed what many people can reliably do", scores: { capacity: 0.85 } },
    ],
  },
  {
    id: "motives.value",
    cell: "motives",
    text: "Do performers see why the standard matters and want to meet it?",
    why: "Motive problems usually trace back to incentives or information; they are rarely fixed by a course alone.",
    options: [
      { label: "Yes — they care about it", scores: { motives: 0.1 } },
      { label: "Mixed — some see it as box-ticking", scores: { motives: 0.5 } },
      { label: "No — widely seen as pointless", scores: { motives: 0.8 } },
    ],
  },
];

/** Running weighted average; each answer is one unit of evidence. */
export function applyScores(state: BemState, scores: Partial<Record<BemCell, number>>, rationale: string): BemState {
  const next = structuredClone(state);
  for (const [cell, s] of Object.entries(scores) as [BemCell, number][]) {
    const c = next[cell];
    c.score = c.evidence === 0 ? s : (c.score * c.evidence + s) / (c.evidence + 1);
    c.score = Math.round(c.score * 1000) / 1000;
    c.evidence += 1;
    if (rationale) c.rationale.push(rationale);
  }
  return next;
}

/** Ask about the cell we know least about; knowledge first (it decides most). */
export function nextQuestion(state: BemState, askedIds: string[]): DiagnosisQuestion | null {
  const remaining = QUESTION_BANK.filter((q) => !askedIds.includes(q.id));
  if (!remaining.length) return null;
  const order = (q: DiagnosisQuestion) => state[q.cell].evidence * 10 + QUESTION_BANK.indexOf(q);
  return [...remaining].sort((a, b) => order(a) - order(b))[0]!;
}

export const MIN_QUESTIONS = 5;
export function isComplete(state: BemState, asked: number): boolean {
  if (asked >= QUESTION_BANK.length) return true;
  if (asked < MIN_QUESTIONS) return false;
  // every environment cell and knowledge must have evidence
  return (["information", "resources", "incentives", "knowledge"] as BemCell[]).every((c) => state[c].evidence > 0);
}

export const NON_TRAINING_REMEDIES: Record<Exclude<BemCell, "knowledge">, string> = {
  information: "Set and communicate a clear, observable standard, and add timely, specific feedback (e.g. a daily scorecard or supervisor check-in).",
  resources: "Fix the environment: repair or provide the tools, remove process friction, or allow the time the task needs. Add a job aid at the point of work.",
  incentives: "Realign consequences so the correct behaviour is not slower or penalised (review targets, recognition and enforcement).",
  capacity: "Address through selection, job redesign, rotation or accommodation rather than training.",
  motives: "Explain the why, involve performers in setting the standard, and check incentives — motive problems usually follow from them.",
};

export interface DiagnosisOutcome {
  training_is_fix: boolean;
  /** Training addresses part of the gap; other causes also need non-training fixes. */
  mixed: boolean;
  primary_cause: BemCell;
  contributing: BemCell[];
  confidence: number;
  recommendation: string;
  non_training_actions: { cell: BemCell; action: string }[];
}

export const CONTRIBUTING_THRESHOLD = 0.5;

/**
 * The routing rule. Training is recommended only when knowledge/skill is a
 * contributing cause AND it is the top cause (or within 0.1 of it).
 * Every other contributing cell gets a named non-training action.
 */
export function decide(state: BemState): DiagnosisOutcome {
  const ranked = [...BEM_CELLS].sort((a, b) => state[b].score - state[a].score);
  const primary = ranked[0]!;
  const top = state[primary].score;
  const contributing = ranked.filter((c) => state[c].score >= CONTRIBUTING_THRESHOLD);
  const k = state.knowledge.score;
  const training_is_fix = k >= CONTRIBUTING_THRESHOLD && top - k <= 0.1;
  const non_training_actions = contributing
    .filter((c): c is Exclude<BemCell, "knowledge"> => c !== "knowledge")
    .map((c) => ({ cell: c, action: NON_TRAINING_REMEDIES[c] }));
  const mixed = training_is_fix && non_training_actions.length > 0;

  const covered = BEM_CELLS.filter((c) => state[c].evidence > 0).length / BEM_CELLS.length;
  const second = state[ranked[1]!].score;
  const separation = Math.min(1, (top - second) / 0.3);
  const confidence = Math.round((0.6 * covered + 0.4 * Math.max(0, separation)) * 100) / 100;

  const recommendation = training_is_fix
    ? mixed
      ? `Training is part of the fix: knowledge/skill is a leading cause. It will not close the gap alone — also act on ${non_training_actions.map((a) => CELL_LABELS[a.cell].toLowerCase()).join(" and ")}.`
      : "Training is the appropriate fix: the gap is primarily a knowledge/skill deficiency."
    : contributing.length
      ? `Do not build training for this gap. The leading cause is ${CELL_LABELS[primary].toLowerCase()}; performers largely know how. ${non_training_actions[0]?.action ?? ""}`
      : "No single cause stands out. Gather more data (observe the work, interview performers) before choosing an intervention.";

  return { training_is_fix, mixed, primary_cause: primary, contributing, confidence, recommendation, non_training_actions };
}
