/**
 * Structured learning-asset model. Assets are stored as typed blocks, not
 * HTML, so the engine can inspect pedagogy (where retrieval happens, how
 * worked examples fade, what feedback says) rather than guess from markup.
 */
import { z } from "zod";
import { BloomLevel, StableId } from "@prism/genome-schema";

export const Objective = z.object({
  text: z.string().min(3).max(300),
  bloom_level: BloomLevel,
});
export type Objective = z.infer<typeof Objective>;

export const Option = z.object({
  text: z.string().min(1).max(400),
  correct: z.boolean(),
  feedback: z.string().max(800).default(""),
});
export type Option = z.infer<typeof Option>;

export const AssessmentItem = z.object({
  id: z.string().min(1).max(64),
  node_id: StableId,
  bloom_level: BloomLevel,
  stem: z.string().min(5).max(1200),
  options: z.array(Option).min(2).max(6),
});
export type AssessmentItem = z.infer<typeof AssessmentItem>;

export const Block = z.discriminatedUnion("type", [
  z.object({ type: z.literal("text"), heading: z.string().max(160).optional(), body: z.string().min(1).max(6000) }),
  z.object({
    type: z.literal("worked_example"),
    title: z.string().max(160),
    steps: z.array(z.string().min(1).max(600)).min(2).max(20),
  }),
  z.object({
    type: z.literal("faded_example"),
    title: z.string().max(160),
    /** blank=true means the learner must supply this step. */
    steps: z.array(z.object({ text: z.string().min(1).max(600), blank: z.boolean() })).min(2).max(20),
  }),
  z.object({ type: z.literal("retrieval"), prompt: z.string().min(5).max(600), model_answer: z.string().min(1).max(1200) }),
  z.object({ type: z.literal("question"), item: AssessmentItem }),
  z.object({ type: z.literal("summary"), points: z.array(z.string().min(1).max(400)).min(1).max(10) }),
]);
export type Block = z.infer<typeof Block>;

export const ReinforcementSchedule = z.object({
  /** Days after completion at which a spaced review is delivered. */
  review_days: z.array(z.number().int().positive().max(365)).max(12),
});
export type ReinforcementSchedule = z.infer<typeof ReinforcementSchedule>;

export const MicroLesson = z.object({
  kind: z.literal("micro_lesson"),
  title: z.string().min(3).max(200),
  node_ids: z.array(StableId).min(1),
  objectives: z.array(Objective).min(1).max(8),
  blocks: z.array(Block).min(1).max(60),
  reinforcement: ReinforcementSchedule.optional(),
});
export type MicroLesson = z.infer<typeof MicroLesson>;

export const Assessment = z.object({
  kind: z.literal("assessment"),
  title: z.string().min(3).max(200),
  node_ids: z.array(StableId).min(1),
  objectives: z.array(Objective).min(1).max(12),
  items: z.array(AssessmentItem).min(1).max(60),
  pass_mark: z.number().min(0).max(1).default(0.8),
});
export type Assessment = z.infer<typeof Assessment>;

export const LearningAsset = z.discriminatedUnion("kind", [MicroLesson, Assessment]);
export type LearningAsset = z.infer<typeof LearningAsset>;
