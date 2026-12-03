import type { BloomLevel, NodeKind } from "@prism/genome-schema";
import type { LearningAsset } from "./assets";

export type RuleId = "P1" | "P2" | "P3" | "P4" | "P5" | "P6" | "P7" | "P8" | "P9" | "P10";

/** Tenant-level house style. Defaults are conservative starting points, not research constants. */
export interface HouseStyle {
  /** Max Flesch–Kincaid grade for learner-facing text. */
  reading_grade_max: number;
  /** Max words in one text segment before it should be split. */
  segment_word_max: number;
  /** Max words of text in one micro-lesson. */
  lesson_word_max: number;
  /** Max consecutive text blocks before a retrieval prompt or question is required. */
  max_text_blocks_between_retrieval: number;
  /** Min words in feedback for it to count as explanatory. */
  feedback_min_words: number;
  /** Overall score an asset needs to pass, in addition to each rule passing. */
  pass_threshold: number;
}

export const DEFAULT_HOUSE_STYLE: HouseStyle = {
  reading_grade_max: 8,
  segment_word_max: 180,
  lesson_word_max: 900,
  max_text_blocks_between_retrieval: 2,
  feedback_min_words: 8,
  pass_threshold: 0.85,
};

export interface NodeInfo {
  kind: NodeKind;
  bloom_level: BloomLevel;
  decay_half_life_days: number;
  title: string;
}

export interface RuleContext {
  style: HouseStyle;
  /** Genome node metadata for the nodes this asset targets. */
  nodes: Record<string, NodeInfo>;
}

/** A machine-readable fix hint — consumed by the auto-revision loop. */
export interface FixHint {
  code: string;
  message: string;
  /** Block index, item id, objective index … */
  target?: string | number;
}

export type Method = "heuristic" | "heuristic+ai_judge";

export interface RuleResult {
  rule_id: RuleId;
  name: string;
  applicable: boolean;
  score: number; // 0..1 (1 when not applicable)
  passed: boolean;
  method: Method;
  evidence: string[];
  fixes: FixHint[];
}

export interface Rule {
  id: RuleId;
  name: string;
  /** One-line statement of the principle, shown to designers. */
  principle: string;
  /** Primary source(s). Never add a citation you have not verified. */
  citations: string[];
  /** Plain-language explanation shown in-app next to the result. */
  explanation: string;
  /** Minimum score for this rule to pass. */
  min_score: number;
  /** Relative weight in the overall score. */
  weight: number;
  appliesTo(asset: LearningAsset, ctx: RuleContext): boolean;
  evaluate(asset: LearningAsset, ctx: RuleContext): Omit<RuleResult, "rule_id" | "name" | "applicable" | "passed" | "method">;
}

/**
 * Optional model-based judge for rules where heuristics are weak
 * (e.g. "is this item truly at the Analyze level?"). Returns a 0–1 score
 * and evidence. The engine never imports a model SDK; callers inject this.
 */
export type Judge = (
  asset: LearningAsset,
  rule: Rule,
  heuristic: RuleResult,
) => Promise<{ score: number; evidence: string[] }>;

export interface PedagogyReport {
  engine_version: string;
  overall_score: number;
  passed: boolean;
  results: RuleResult[];
}
