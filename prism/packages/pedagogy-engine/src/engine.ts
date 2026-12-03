import { LearningAsset } from "./assets";
import { RULES } from "./rules";
import { DEFAULT_HOUSE_STYLE, type HouseStyle, type Judge, type PedagogyReport, type Rule, type RuleContext, type RuleId, type RuleResult } from "./types";

export const ENGINE_VERSION = "1.0.0";

export interface ScoreOptions {
  style?: Partial<HouseStyle>;
  nodes?: RuleContext["nodes"];
  rules?: Rule[];
}

function finalize(results: RuleResult[], rules: Rule[], style: HouseStyle): PedagogyReport {
  const applicable = results.filter((r) => r.applicable);
  const weightOf = (id: RuleId) => rules.find((r) => r.id === id)!.weight;
  const totalW = applicable.reduce((n, r) => n + weightOf(r.rule_id), 0);
  const overall = totalW ? applicable.reduce((n, r) => n + r.score * weightOf(r.rule_id), 0) / totalW : 1;
  const overall_score = Math.round(overall * 1000) / 1000;
  return {
    engine_version: ENGINE_VERSION,
    overall_score,
    passed: applicable.every((r) => r.passed) && overall_score >= style.pass_threshold,
    results,
  };
}

function runRule(rule: Rule, asset: LearningAsset, ctx: RuleContext): RuleResult {
  if (!rule.appliesTo(asset, ctx)) {
    return { rule_id: rule.id, name: rule.name, applicable: false, score: 1, passed: true, method: "heuristic", evidence: [], fixes: [] };
  }
  const r = rule.evaluate(asset, ctx);
  const score = Math.round(r.score * 1000) / 1000;
  return { rule_id: rule.id, name: rule.name, applicable: true, method: "heuristic", ...r, score, passed: score >= rule.min_score };
}

/** Deterministic, heuristic-only scoring. Pure and synchronous. */
export function scoreAsset(input: LearningAsset, opts: ScoreOptions = {}): PedagogyReport {
  const asset = LearningAsset.parse(input);
  const style = { ...DEFAULT_HOUSE_STYLE, ...opts.style };
  const rules = opts.rules ?? RULES;
  const ctx: RuleContext = { style, nodes: opts.nodes ?? {} };
  return finalize(rules.map((rule) => runRule(rule, asset, ctx)), rules, style);
}

/**
 * Heuristics plus optional injected judges. A judge can only LOWER a rule's
 * score (min of the two): models are used to catch problems heuristics miss,
 * never to wave through something the heuristics flagged.
 */
export async function scoreAssetWithJudges(
  input: LearningAsset,
  judges: Partial<Record<RuleId, Judge>>,
  opts: ScoreOptions = {},
): Promise<PedagogyReport> {
  const asset = LearningAsset.parse(input);
  const style = { ...DEFAULT_HOUSE_STYLE, ...opts.style };
  const rules = opts.rules ?? RULES;
  const ctx: RuleContext = { style, nodes: opts.nodes ?? {} };
  const results = await Promise.all(
    rules.map(async (rule) => {
      const h = runRule(rule, asset, ctx);
      const judge = judges[rule.id];
      if (!h.applicable || !judge) return h;
      const j = await judge(asset, rule, h);
      const score = Math.round(Math.min(h.score, Math.max(0, Math.min(1, j.score))) * 1000) / 1000;
      return { ...h, method: "heuristic+ai_judge" as const, score, passed: score >= rule.min_score, evidence: [...h.evidence, ...j.evidence.map((e) => `AI judge: ${e}`)] };
    }),
  );
  return finalize(results, rules, style);
}

/** Rule catalogue for the in-app "why" panel and the public docs. */
export function ruleCatalogue() {
  return RULES.map(({ id, name, principle, citations, explanation, min_score, weight }) => ({
    id, name, principle, citations, explanation, min_score, weight,
  }));
}
