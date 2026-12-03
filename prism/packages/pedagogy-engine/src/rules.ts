/**
 * Pedagogy Engine v1 — ten rules. Each encodes a named, published principle.
 * The heuristics are deliberately simple and transparent; their purpose is to
 * catch clear violations before a human reviews, not to replace that review.
 */
import { bloomRank, type BloomLevel } from "@prism/genome-schema";
import type { AssessmentItem, Block, LearningAsset, MicroLesson } from "./assets";
import { contentWords, fleschKincaidGrade, words } from "./text";
import type { FixHint, Rule } from "./types";

const clamp = (x: number) => Math.max(0, Math.min(1, x));
const isLesson = (a: LearningAsset): a is MicroLesson => a.kind === "micro_lesson";
const lessonItems = (a: MicroLesson) =>
  a.blocks.flatMap((b) => (b.type === "question" ? [b.item] : []));
const allItems = (a: LearningAsset): AssessmentItem[] => (isLesson(a) ? lessonItems(a) : a.items);

// ---------------------------------------------------------------- P1
/** Observable action verbs (after Mager). Not exhaustive; extend per tenant. */
const OBSERVABLE = new Set(
  ("identify list name state define describe explain classify compare contrast select choose " +
    "demonstrate perform complete execute apply use operate inspect check verify calculate measure " +
    "estimate sequence order locate report record document diagnose troubleshoot analyze distinguish " +
    "differentiate prioritize evaluate judge justify assess critique decide recommend plan design " +
    "construct create produce write draft build position signal reverse brake adjust stop scan " +
    "conduct respond escalate de-escalate recognize recall match label summarize predict").split(/\s+/),
);
const VAGUE = ["understand", "know", "learn", "appreciate", "be aware", "be familiar", "grasp", "realize", "comprehend", "believe"];

export const P1: Rule = {
  id: "P1",
  name: "Measurable objectives",
  principle: "Each objective names an observable performance, so it can be assessed.",
  citations: ["Mager, R. F. (1962). Preparing Instructional Objectives. Fearon."],
  explanation:
    "An objective like 'understand safe reversing' cannot be observed or tested. 'Perform a GOAL walk-around before reversing' can. Rewrite vague verbs into actions a supervisor could see.",
  min_score: 1,
  weight: 2,
  appliesTo: () => true,
  evaluate(asset) {
    const fixes: FixHint[] = [];
    const evidence: string[] = [];
    let ok = 0;
    asset.objectives.forEach((o, i) => {
      const lower = o.text.toLowerCase();
      const vague = VAGUE.find((v) => new RegExp(`\\b${v}\\b`).test(lower));
      const firstVerb = words(lower.replace(/^(the learner|learners|you)\s+(will|can|should)\s+(be able to\s+)?/, ""))[0] ?? "";
      const observable = OBSERVABLE.has(firstVerb) || [...OBSERVABLE].some((v) => lower.startsWith(v + " "));
      if (observable && !vague) ok++;
      else {
        evidence.push(`Objective ${i + 1} "${o.text}" ${vague ? `uses the unobservable verb "${vague}"` : `does not start with an observable action verb`}.`);
        fixes.push({ code: "P1.rewrite_objective", message: "Start with an observable action verb (e.g. identify, perform, decide).", target: i });
      }
    });
    return { score: ok / asset.objectives.length, evidence, fixes };
  },
};

// ---------------------------------------------------------------- P2
function activityLevels(a: LearningAsset): BloomLevel[] {
  if (!isLesson(a)) return a.items.map((i) => i.bloom_level);
  const levels: BloomLevel[] = [];
  for (const b of a.blocks) {
    if (b.type === "question") levels.push(b.item.bloom_level);
    else if (b.type === "retrieval") levels.push("remember");
    else if (b.type === "faded_example") levels.push("apply");
  }
  return levels;
}

export const P2: Rule = {
  id: "P2",
  name: "Constructive alignment",
  principle: "Every objective is practised or assessed at (at least) the cognitive level it states.",
  citations: [
    "Biggs, J. (1996). Enhancing teaching through constructive alignment. Higher Education, 32(3), 347–364.",
    "Anderson, L. W., & Krathwohl, D. R. (Eds.) (2001). A Taxonomy for Learning, Teaching, and Assessing. Longman.",
  ],
  explanation:
    "If an objective says 'decide' (Evaluate) but every question only asks learners to recall a fact (Remember), the asset trains and measures the wrong thing. Add an activity at the objective's level.",
  min_score: 1,
  weight: 2,
  appliesTo: () => true,
  evaluate(asset) {
    const levels = activityLevels(asset).map(bloomRank);
    const evidence: string[] = [];
    const fixes: FixHint[] = [];
    let covered = 0;
    asset.objectives.forEach((o, i) => {
      const need = bloomRank(o.bloom_level);
      if (levels.some((l) => l >= need)) covered++;
      else {
        evidence.push(`Objective ${i + 1} is at "${o.bloom_level}" but no activity reaches that level (highest: ${levels.length ? Math.max(...levels) : "none"} of 6).`);
        fixes.push({ code: "P2.add_aligned_activity", message: `Add a question or practice at the "${o.bloom_level}" level.`, target: i });
      }
    });
    return { score: covered / asset.objectives.length, evidence, fixes };
  },
};

// ---------------------------------------------------------------- P3
const textBlocks = (a: MicroLesson) =>
  a.blocks.map((b, i) => [b, i] as const).filter((x): x is readonly [Extract<Block, { type: "text" }>, number] => x[0].type === "text");

export const P3: Rule = {
  id: "P3",
  name: "Segmenting (manage intrinsic load)",
  principle: "Present complex material in learner-paced segments rather than one continuous unit.",
  citations: [
    "Sweller, J. (1988). Cognitive load during problem solving: Effects on learning. Cognitive Science, 12(2), 257–285.",
    "Mayer, R. E. (2009). Multimedia Learning (2nd ed.), segmenting principle. Cambridge University Press.",
  ],
  explanation:
    "Long unbroken passages overload working memory. Keep each text segment short and the whole micro-lesson within the house-style length; split anything longer.",
  min_score: 1,
  weight: 1,
  appliesTo: (a) => isLesson(a),
  evaluate(asset, { style }) {
    const a = asset as MicroLesson;
    const segs = textBlocks(a);
    const evidence: string[] = [];
    const fixes: FixHint[] = [];
    let okSegs = 0;
    let total = 0;
    for (const [b, i] of segs) {
      const n = words(b.body).length;
      total += n;
      if (n <= style.segment_word_max) okSegs++;
      else {
        evidence.push(`Block ${i + 1} has ${n} words (limit ${style.segment_word_max}).`);
        fixes.push({ code: "P3.split_segment", message: "Split this segment at a natural break.", target: i });
      }
    }
    let score = segs.length ? okSegs / segs.length : 1;
    if (total > style.lesson_word_max) {
      evidence.push(`Lesson text totals ${total} words (limit ${style.lesson_word_max}).`);
      fixes.push({ code: "P3.shorten_lesson", message: "Move secondary content to a job aid or a second lesson." });
      score *= style.lesson_word_max / total;
    }
    return { score: clamp(score), evidence, fixes };
  },
};

// ---------------------------------------------------------------- P4
const SEDUCTIVE = [
  "fun fact", "did you know", "interestingly", "as we all know", "it goes without saying",
  "in today's fast-paced world", "needless to say", "believe it or not", "trivia",
];

export const P4: Rule = {
  id: "P4",
  name: "Coherence (cut extraneous material)",
  principle: "People learn better when extraneous words, sounds and pictures are excluded.",
  citations: ["Mayer, R. E. (2009). Multimedia Learning (2nd ed.), coherence principle. Cambridge University Press."],
  explanation:
    "Interesting-but-irrelevant detail ('seductive details') competes for attention with what matters. Each segment should serve a stated objective.",
  min_score: 0.8,
  weight: 1,
  appliesTo: (a) => isLesson(a),
  evaluate(asset) {
    const a = asset as MicroLesson;
    const anchor = contentWords([a.title, ...a.objectives.map((o) => o.text)].join(" "));
    const segs = textBlocks(a);
    const evidence: string[] = [];
    const fixes: FixHint[] = [];
    let ok = 0;
    for (const [b, i] of segs) {
      const lower = b.body.toLowerCase();
      const filler = SEDUCTIVE.find((p) => lower.includes(p));
      const overlap = [...contentWords(`${b.heading ?? ""} ${b.body}`)].some((w) => anchor.has(w));
      if (!filler && overlap) ok++;
      else {
        evidence.push(
          filler ? `Block ${i + 1} contains seductive-detail phrasing ("${filler}").` : `Block ${i + 1} shares no key terms with the title or objectives.`,
        );
        fixes.push({ code: "P4.remove_extraneous", message: "Remove or tie this segment to an objective.", target: i });
      }
    }
    return { score: segs.length ? ok / segs.length : 1, evidence, fixes };
  },
};

// ---------------------------------------------------------------- P5
export const P5: Rule = {
  id: "P5",
  name: "Retrieval practice density",
  principle: "Practising recall strengthens long-term retention more than re-studying.",
  citations: [
    "Roediger, H. L., & Karpicke, J. D. (2006). Test-enhanced learning: Taking memory tests improves long-term retention. Psychological Science, 17(3), 249–255.",
  ],
  explanation:
    "Learners should have to pull information out of memory regularly, not just read. Insert a recall prompt or check question after every few segments.",
  min_score: 1,
  weight: 1.5,
  appliesTo: (a) => isLesson(a),
  evaluate(asset, { style }) {
    const a = asset as MicroLesson;
    const evidence: string[] = [];
    const fixes: FixHint[] = [];
    let run = 0;
    let runs = 0;
    let violations = 0;
    let retrievals = 0;
    a.blocks.forEach((b, i) => {
      if (b.type === "text") {
        run++;
        if (run === style.max_text_blocks_between_retrieval + 1) {
          violations++;
          evidence.push(`Blocks before ${i + 1}: ${run} text segments in a row with no retrieval.`);
          fixes.push({ code: "P5.insert_retrieval", message: "Insert a recall prompt here.", target: i });
        }
      } else if (b.type === "retrieval" || b.type === "question") {
        if (run > 0) runs++;
        run = 0;
        retrievals++;
      }
    });
    if (run > 0) runs++;
    if (retrievals === 0) {
      evidence.push("The lesson contains no retrieval prompts or questions.");
      fixes.push({ code: "P5.insert_retrieval", message: "Add at least one recall prompt.", target: a.blocks.length });
      return { score: 0, evidence, fixes };
    }
    return { score: clamp(1 - violations / Math.max(1, runs)), evidence, fixes };
  },
};

// ---------------------------------------------------------------- P6
export const P6: Rule = {
  id: "P6",
  name: "Worked examples, then fading",
  principle: "For novices learning procedures, study worked examples first, then fade the support step by step.",
  citations: [
    "Sweller, J., & Cooper, G. A. (1985). The use of worked examples as a substitute for problem solving in learning algebra. Cognition and Instruction, 2(1), 59–89.",
    "Renkl, A., & Atkinson, R. K. (2003). Structuring the transition from example study to problem solving in cognitive skill acquisition. Educational Psychologist, 38(1), 15–22.",
  ],
  explanation:
    "When the target is a procedure or decision, show a fully worked example, then one with steps blanked out for the learner, before asking them to perform unaided.",
  min_score: 1,
  weight: 1.5,
  appliesTo: (a, ctx) => isLesson(a) && a.node_ids.some((id) => ["procedure", "decision"].includes(ctx.nodes[id]?.kind ?? "")),
  evaluate(asset) {
    const a = asset as MicroLesson;
    const evidence: string[] = [];
    const fixes: FixHint[] = [];
    const firstWorked = a.blocks.findIndex((b) => b.type === "worked_example");
    const faded = a.blocks.map((b, i) => [b, i] as const).filter(([b]) => b.type === "faded_example");
    let score = 0;
    if (firstWorked >= 0) score += 0.4;
    else {
      evidence.push("No fully worked example for this procedure.");
      fixes.push({ code: "P6.add_worked_example", message: "Add a fully worked example before practice." });
    }
    if (faded.length) {
      const before = firstWorked >= 0 && faded.every(([, i]) => i > firstWorked);
      const ratios = faded.map(([b]) => {
        const steps = (b as Extract<Block, { type: "faded_example" }>).steps;
        return steps.filter((s) => s.blank).length / steps.length;
      });
      const nonDecreasing = ratios.every((r, i) => i === 0 || r >= ratios[i - 1]!);
      const hasBlanks = ratios.every((r) => r > 0);
      if (before && nonDecreasing && hasBlanks) score += 0.4;
      else {
        evidence.push("Faded examples must come after the worked example, contain blanks, and blank more steps as they progress.");
        fixes.push({ code: "P6.fix_fading", message: "Order faded examples after the worked example and increase blanks progressively." });
      }
    } else {
      evidence.push("No faded example between the worked example and independent practice.");
      fixes.push({ code: "P6.add_faded_example", message: "Add a partially completed example with blanked steps." });
    }
    const lastSupport = Math.max(firstWorked, ...faded.map(([, i]) => i));
    const independent = a.blocks.some((b, i) => i > lastSupport && b.type === "question" && bloomRank(b.item.bloom_level) >= bloomRank("apply"));
    if (independent) score += 0.2;
    else {
      evidence.push("No independent practice at the Apply level after the examples.");
      fixes.push({ code: "P6.add_independent_practice", message: "End with an Apply-level question the learner answers unaided." });
    }
    return { score, evidence, fixes };
  },
};

// ---------------------------------------------------------------- P7
const CONTENTLESS = /^(correct|incorrect|wrong|right|no|yes|try again|well done|good job|not quite)[.!]?$/i;

export const P7: Rule = {
  id: "P7",
  name: "Elaborated feedback",
  principle: "Feedback is most effective when it explains why and points to what to do next, not just right/wrong.",
  citations: [
    "Hattie, J., & Timperley, H. (2007). The power of feedback. Review of Educational Research, 77(1), 81–112.",
    "Shute, V. J. (2008). Focus on formative feedback. Review of Educational Research, 78(1), 153–189.",
  ],
  explanation:
    "'Incorrect' teaches nothing. Each option's feedback should say why it is right or wrong and what the learner should do or remember instead.",
  min_score: 0.9,
  weight: 1.5,
  appliesTo: (a) => allItems(a).length > 0,
  evaluate(asset, { style }) {
    const evidence: string[] = [];
    const fixes: FixHint[] = [];
    let good = 0;
    let total = 0;
    for (const item of allItems(asset)) {
      item.options.forEach((o, oi) => {
        total++;
        const fb = o.feedback.trim();
        if (!fb || CONTENTLESS.test(fb) || words(fb).length < style.feedback_min_words) {
          evidence.push(`Item ${item.id}, option ${oi + 1}: feedback ${fb ? `"${fb}" is too thin` : "is missing"}.`);
          fixes.push({ code: "P7.elaborate_feedback", message: "Explain why, and what to do instead.", target: `${item.id}:${oi}` });
        } else good++;
      });
    }
    return { score: total ? good / total : 1, evidence, fixes };
  },
};

// ---------------------------------------------------------------- P8
export const P8: Rule = {
  id: "P8",
  name: "Item-writing quality",
  principle: "Multiple-choice items need one defensible answer, plausible distractors and no answer cues.",
  citations: [
    "Haladyna, T. M., Downing, S. M., & Rodriguez, M. C. (2002). A review of multiple-choice item-writing guidelines for classroom assessment. Applied Measurement in Education, 15(3), 309–333.",
  ],
  explanation:
    "Flaws like 'all of the above', a correct answer that is noticeably longer than the others, or an un-emphasised 'NOT' let test-wise learners score without knowing the content.",
  min_score: 1,
  weight: 1.5,
  appliesTo: (a) => allItems(a).length > 0,
  evaluate(asset) {
    const evidence: string[] = [];
    const fixes: FixHint[] = [];
    const items = allItems(asset);
    let ok = 0;
    for (const item of items) {
      const problems: string[] = [];
      const correct = item.options.filter((o) => o.correct);
      if (correct.length !== 1) problems.push(`${correct.length} options marked correct (need exactly 1)`);
      if (item.options.length < 3) problems.push("fewer than 3 options");
      if (item.options.some((o) => /\b(all|none) of the above\b/i.test(o.text))) problems.push('uses "all/none of the above"');
      if (/\b(not|except)\b/.test(item.stem)) problems.push("negative stem without emphasis (write NOT in capitals)");
      if (correct.length === 1) {
        const distractors = item.options.filter((o) => !o.correct);
        const mean = distractors.reduce((n, o) => n + o.text.length, 0) / Math.max(1, distractors.length);
        if (correct[0]!.text.length > 1.6 * mean && correct[0]!.text.length - mean > 20) problems.push("correct option is conspicuously longest");
      }
      if (problems.length) {
        evidence.push(`Item ${item.id}: ${problems.join("; ")}.`);
        fixes.push({ code: "P8.fix_item", message: problems.join("; "), target: item.id });
      } else ok++;
    }
    return { score: items.length ? ok / items.length : 1, evidence, fixes };
  },
};

// ---------------------------------------------------------------- P9
export const P9: Rule = {
  id: "P9",
  name: "Spaced reinforcement",
  principle: "Distributing review over time produces better retention than massed practice.",
  citations: [
    "Cepeda, N. J., Pashler, H., Vul, E., Wixted, J. T., & Rohrer, D. (2006). Distributed practice in verbal recall tasks: A review and quantitative synthesis. Psychological Bulletin, 132(3), 354–380.",
  ],
  explanation:
    "A single exposure decays. Attach at least two spaced reviews, with gaps that grow, and schedule the first one before the competency's estimated half-life.",
  min_score: 1,
  weight: 1,
  appliesTo: (a) => isLesson(a),
  evaluate(asset, ctx) {
    const a = asset as MicroLesson;
    const days = a.reinforcement?.review_days ?? [];
    const evidence: string[] = [];
    const fixes: FixHint[] = [];
    const halfLives = a.node_ids.map((id) => ctx.nodes[id]?.decay_half_life_days).filter((x): x is number => !!x);
    const minHalf = halfLives.length ? Math.min(...halfLives) : undefined;
    let score = 0;
    if (days.length >= 2) score += 0.4;
    else {
      evidence.push(`${days.length} spaced review(s) scheduled; need at least 2.`);
      fixes.push({ code: "P9.add_schedule", message: "Attach a spaced review schedule." });
    }
    const expanding = days.every((d, i) => i === 0 || d > days[i - 1]!);
    if (days.length >= 2 && expanding) score += 0.3;
    else if (days.length >= 2) {
      evidence.push("Review gaps should increase.");
      fixes.push({ code: "P9.add_schedule", message: "Use increasing gaps." });
    }
    if (days.length && (minHalf === undefined || days[0]! <= minHalf)) score += 0.3;
    else if (days.length) {
      evidence.push(`First review on day ${days[0]} is after the shortest estimated half-life (${minHalf} days).`);
      fixes.push({ code: "P9.add_schedule", message: "Move the first review earlier." });
    }
    return { score, evidence, fixes };
  },
};

// ---------------------------------------------------------------- P10
function learnerText(a: LearningAsset): string {
  if (!isLesson(a)) return a.items.map((i) => i.stem).join("\n");
  return a.blocks
    .map((b) =>
      b.type === "text" ? b.body
      : b.type === "retrieval" ? b.prompt
      : b.type === "question" ? b.item.stem
      : b.type === "summary" ? b.points.join(". ") + "."
      : b.steps.map((s) => (typeof s === "string" ? s : s.text)).join(". ") + ".",
    )
    .join("\n");
}

export const P10: Rule = {
  id: "P10",
  name: "Reading level",
  principle: "Learner-facing text meets the organisation's reading-level specification.",
  citations: [
    "Kincaid, J. P., Fishburne, R. P., Rogers, R. L., & Chissom, B. S. (1975). Derivation of new readability formulas for Navy enlisted personnel. Research Branch Report 8-75, Naval Technical Training Command.",
  ],
  explanation:
    "Flesch–Kincaid grade is a rough proxy (it counts sentence and word length, not meaning), so treat it as a guardrail. Shorten sentences and prefer common words to bring the grade down.",
  min_score: 1,
  weight: 1,
  appliesTo: (a) => words(learnerText(a)).length >= 10,
  evaluate(asset, { style }) {
    const grade = fleschKincaidGrade(learnerText(asset));
    if (grade === null) return { score: 1, evidence: ["Too little text to measure."], fixes: [] };
    const g = Math.round(grade * 10) / 10;
    if (g <= style.reading_grade_max) return { score: 1, evidence: [`Flesch–Kincaid grade ${g} (limit ${style.reading_grade_max}).`], fixes: [] };
    return {
      score: clamp(1 - (g - style.reading_grade_max) / 4),
      evidence: [`Flesch–Kincaid grade ${g} exceeds the limit of ${style.reading_grade_max}.`],
      fixes: [{ code: "P10.simplify", message: "Shorten sentences and use plainer words." }],
    };
  },
};

export const RULES: Rule[] = [P1, P2, P3, P4, P5, P6, P7, P8, P9, P10];
