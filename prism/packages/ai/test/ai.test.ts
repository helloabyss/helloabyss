import { describe, expect, it } from "vitest";
import { scoreAsset } from "@prism/pedagogy-engine";
import {
  AiService, applyScores, decide, draftGenomeDeterministic, emptyBemState, generateLessonDeterministic,
  isComplete, nextQuestion, outputSchemaForTest, QUESTION_BANK, structuralAutofix, type AiRunRecord,
} from "../src/testing";
import { topoSort } from "@prism/genome-vcs";

const runs: AiRunRecord[] = [];
const ai = new AiService({ mode: "deterministic", logger: async (r) => { runs.push(r); return `run-${runs.length}`; } });

describe("diagnosis routing (honesty engine)", () => {
  it("recommends training when knowledge/skill is the leading cause", () => {
    let s = emptyBemState();
    s = applyScores(s, { knowledge: 0.9 }, "");
    s = applyScores(s, { information: 0.1, resources: 0.1, incentives: 0.1, capacity: 0.1, motives: 0.1 }, "");
    const o = decide(s);
    expect(o.training_is_fix).toBe(true);
    expect(o.mixed).toBe(false);
    expect(o.primary_cause).toBe("knowledge");
  });
  it("says NOT to build training when people can already do it and the environment is the cause", () => {
    let s = emptyBemState();
    s = applyScores(s, { knowledge: 0.1, incentives: 0.6, information: 0.55 }, "");
    s = applyScores(s, { resources: 0.9 }, "");
    s = applyScores(s, { capacity: 0.1, motives: 0.2 }, "");
    const o = decide(s);
    expect(o.training_is_fix).toBe(false);
    expect(o.primary_cause).toBe("resources");
    expect(o.recommendation).toMatch(/Do not build training/);
    expect(o.non_training_actions.map((a) => a.cell)).toEqual(["resources", "incentives", "information"]);
  });
  it("reports a mixed diagnosis: training plus non-training actions", () => {
    let s = emptyBemState();
    s = applyScores(s, { knowledge: 0.85 }, "");
    s = applyScores(s, { resources: 0.8, information: 0.2, incentives: 0.2, capacity: 0.1, motives: 0.1 }, "");
    const o = decide(s);
    expect(o.training_is_fix).toBe(true);
    expect(o.mixed).toBe(true);
    expect(o.non_training_actions.map((a) => a.cell)).toEqual(["resources"]);
  });
  it("does not recommend training when knowledge trails the top cause by more than 0.1", () => {
    let s = emptyBemState();
    s = applyScores(s, { incentives: 0.9, knowledge: 0.6, information: 0.2, resources: 0.2, capacity: 0.1, motives: 0.1 }, "");
    expect(decide(s).training_is_fix).toBe(false);
  });
  it("asks the gun-to-the-head question first and covers environment cells before finishing", () => {
    let s = emptyBemState();
    expect(nextQuestion(s, [])!.id).toBe("knowledge.gun_to_head");
    const asked: string[] = [];
    while (!isComplete(s, asked.length)) {
      const q = nextQuestion(s, asked)!;
      asked.push(q.id);
      s = applyScores(s, q.options[0]!.scores, "");
    }
    expect(asked.length).toBeGreaterThanOrEqual(5);
    for (const c of ["information", "resources", "incentives", "knowledge"] as const) expect(s[c].evidence).toBeGreaterThan(0);
  });
  it("runs a full deterministic interview through the service and logs every turn", async () => {
    let state = emptyBemState();
    let q = ai.firstQuestion();
    const history: { question: typeof q; answer: string }[] = [];
    let outcome = null;
    for (let guard = 0; guard < QUESTION_BANK.length + 1; guard++) {
      const optionIndex = q.id === "knowledge.gun_to_head" ? 2 : 0;
      const r = await ai.diagnosisTurn({ problem: "FCR 61% → 75%", history, state, question: q, answer: q.options[optionIndex]!, optionIndex });
      history.push({ question: q, answer: q.options[optionIndex]! });
      state = r.state;
      if (r.done) { outcome = r.outcome; break; }
      q = r.next!;
    }
    expect(outcome?.training_is_fix).toBe(true);
    expect(runs.every((r) => r.provider === "deterministic" && r.prompt_id === "diagnosis.turn" && r.prompt_version === 1)).toBe(true);
  });
  it("offline mode does not score free text without a selected option", async () => {
    const q = ai.firstQuestion();
    const r = await ai.diagnosisTurn({ problem: "x", history: [], state: emptyBemState(), question: q, answer: "they kind of know" });
    expect(r.next?.id).toBe(q.id);
    expect(r.state.knowledge.evidence).toBe(0);
  });
});

describe("deterministic generation", () => {
  it("drafts an acyclic genome from target behaviours", () => {
    const g = draftGenomeDeterministic({ kpi_name: "Incidents", audience: "Drivers", behaviors: ["Reverse using GOAL", "Keep following distance"] });
    expect(g.nodes).toHaveLength(6);
    expect(topoSort(g).ok).toBe(true);
    expect(g.nodes.every((n) => n.decay_source === "default_heuristic")).toBe(true);
  });
  it("labels generated lessons as SME scaffolds and passes structural rules", () => {
    const l = generateLessonDeterministic({ stable_id: "reverse", kind: "procedure", title: "Reverse using GOAL", description: "d", bloom_level: "apply", decay_half_life_days: 21 });
    expect(JSON.stringify(l)).toContain("[SME");
    const r = scoreAsset(l, { nodes: { reverse: { kind: "procedure", bloom_level: "apply", decay_half_life_days: 21, title: "x" } } });
    for (const id of ["P1", "P2", "P5", "P6", "P8", "P9"]) expect(r.results.find((x) => x.rule_id === id)!.passed).toBe(true);
  });
});

describe("structural autofix + revise loop", () => {
  const nodes = { reverse: { kind: "procedure" as const, bloom_level: "apply" as const, decay_half_life_days: 21, title: "Reverse" } };
  const broken = {
    kind: "micro_lesson" as const, title: "Reverse safely", node_ids: ["reverse"],
    objectives: [{ text: "Perform a safe reverse with a walk-around check.", bloom_level: "apply" as const }],
    blocks: [
      { type: "text" as const, body: "Reversing safely needs a walk-around check. You look behind the van first." },
      { type: "text" as const, body: "A safe reverse is slow. Keep the window down to hear people." },
      { type: "text" as const, body: "Stop if anything moves behind the van while reversing." },
      { type: "worked_example" as const, title: "Reverse into a bay", steps: ["Stop.", "Get out and look.", "Get back in.", "Reverse slowly."] },
      { type: "question" as const, item: { id: "q1", node_id: "reverse", bloom_level: "apply" as const, stem: "You must reverse into a bay. What do you do first?", options: [
        { text: "Stop and walk behind the van to look.", correct: true, feedback: "Right, a walk-around reveals what the mirrors cannot show you." },
        { text: "Reverse slowly while using the mirrors.", correct: false, feedback: "Mirrors miss low objects near the bumper, so look first." },
        { text: "Sound the horn and then reverse slowly.", correct: false, feedback: "A horn does not show you posts or kerbs, so look first." },
      ] } },
    ],
  };
  it("fixes retrieval density, fading and spacing mechanically", () => {
    const before = scoreAsset(broken, { nodes });
    expect(before.passed).toBe(false);
    const { asset, applied } = structuralAutofix(broken, before, [21]);
    expect(applied).toEqual(expect.arrayContaining(["inserted retrieval prompt", "added faded example"]));
    const after = scoreAsset(asset, { nodes });
    for (const id of ["P5", "P6", "P9"]) expect(after.results.find((x) => x.rule_id === id)!.passed).toBe(true);
  });
  it("scoreAndRevise converges and records history", async () => {
    const r = await ai.scoreAndRevise(broken, { nodes, style: { reading_grade_max: 8, segment_word_max: 180, lesson_word_max: 900, max_text_blocks_between_retrieval: 2, feedback_min_words: 8, pass_threshold: 0.85 } });
    expect(r.report.passed).toBe(true);
    expect(r.rounds).toBe(1);
    expect(r.history[0]!.report.passed).toBe(false);
  });
});

describe("structured-output schema relaxation", () => {
  it("closes objects, requires all properties and drops unsupported keywords", () => {
    const s = outputSchemaForTest() as { properties: { title: Record<string, unknown> }; additionalProperties: boolean; required: string[] };
    expect(s.additionalProperties).toBe(false);
    expect(s.required).toContain("blocks");
    expect(s.properties.title).not.toHaveProperty("minLength");
  });
});
