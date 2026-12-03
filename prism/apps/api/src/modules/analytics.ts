/**
 * Evaluation maths (Phase 1: Kirkpatrick L2 — learning). Pure functions so
 * they are easy to test and audit.
 */
export interface Answer {
  userId: string;
  itemId: string;
  nodeId: string | null;
  success: boolean;
  timestamp: number;
}

/** Keeps each learner's FIRST attempt at each item (later attempts follow feedback, so they overstate mastery). */
export function firstAttempts(answers: Answer[]): Answer[] {
  const seen = new Set<string>();
  return [...answers].sort((a, b) => a.timestamp - b.timestamp).filter((a) => {
    const k = `${a.userId}|${a.itemId}`;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

export interface ItemStat {
  itemId: string;
  nodeId: string | null;
  n: number;
  /** Classical difficulty index p: proportion answering correctly. */
  difficulty: number;
  /**
   * Upper–lower discrimination index D = p(upper 27%) − p(lower 27%), groups
   * formed by learners' total first-attempt score (Kelley, 1939). Null when
   * fewer than 10 learners — too few for a stable estimate.
   */
  discrimination: number | null;
  flag: string | null;
}

export function itemAnalysis(answers: Answer[]): ItemStat[] {
  const first = firstAttempts(answers);
  const totals = new Map<string, number>();
  for (const a of first) totals.set(a.userId, (totals.get(a.userId) ?? 0) + (a.success ? 1 : 0));
  const ranked = [...totals.entries()].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).map(([u]) => u);
  const k = Math.max(1, Math.round(ranked.length * 0.27));
  const upper = new Set(ranked.slice(0, k));
  const lower = new Set(ranked.slice(-k));
  const byItem = new Map<string, Answer[]>();
  for (const a of first) byItem.set(a.itemId, [...(byItem.get(a.itemId) ?? []), a]);
  const p = (xs: Answer[]) => (xs.length ? xs.filter((x) => x.success).length / xs.length : 0);
  const round = (x: number) => Math.round(x * 1000) / 1000;

  return [...byItem.entries()].map(([itemId, xs]) => {
    const difficulty = round(p(xs));
    const discrimination = ranked.length >= 10 ? round(p(xs.filter((x) => upper.has(x.userId))) - p(xs.filter((x) => lower.has(x.userId)))) : null;
    const flag =
      discrimination !== null && discrimination < 0 ? "negative discrimination — check the answer key"
      : difficulty > 0.95 ? "very easy — may not measure the objective"
      : difficulty < 0.3 ? "very hard — check wording and instruction"
      : discrimination !== null && discrimination < 0.2 ? "weak discrimination"
      : null;
    return { itemId, nodeId: xs[0]!.nodeId, n: xs.length, difficulty, discrimination, flag };
  }).sort((a, b) => (a.itemId < b.itemId ? -1 : 1));
}

export interface NodeMastery {
  nodeId: string;
  learners: number;
  attempts: number;
  /** Mean first-attempt correctness on items for this node. */
  correctRate: number;
  /** Learners with ≥ threshold correct on this node's items. */
  masteredLearners: number;
}

export function nodeMastery(answers: Answer[], threshold = 0.8): NodeMastery[] {
  const first = firstAttempts(answers).filter((a) => a.nodeId);
  const byNode = new Map<string, Answer[]>();
  for (const a of first) byNode.set(a.nodeId!, [...(byNode.get(a.nodeId!) ?? []), a]);
  return [...byNode.entries()].map(([nodeId, xs]) => {
    const byUser = new Map<string, Answer[]>();
    for (const a of xs) byUser.set(a.userId, [...(byUser.get(a.userId) ?? []), a]);
    const mastered = [...byUser.values()].filter((u) => u.filter((x) => x.success).length / u.length >= threshold).length;
    return { nodeId, learners: byUser.size, attempts: xs.length, correctRate: Math.round((xs.filter((x) => x.success).length / xs.length) * 1000) / 1000, masteredLearners: mastered };
  }).sort((a, b) => a.correctRate - b.correctRate);
}
