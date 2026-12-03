import { describe, expect, it } from "vitest";
import { fleschKincaidGrade, ruleCatalogue, scoreAsset, scoreAssetWithJudges, type RuleId } from "../src";
import { badLesson, goodAssessment, goodLesson, nodes } from "./fixtures";

const byId = (r: ReturnType<typeof scoreAsset>, id: RuleId) => r.results.find((x) => x.rule_id === id)!;

describe("pedagogy engine — good assets pass", () => {
  it("passes a well-built procedural micro-lesson on every applicable rule", () => {
    const r = scoreAsset(goodLesson, { nodes });
    const failing = r.results.filter((x) => !x.passed).map((x) => `${x.rule_id}: ${x.evidence.join(" ")}`);
    expect(failing).toEqual([]);
    expect(r.passed).toBe(true);
    expect(r.overall_score).toBe(1);
  });
  it("passes a well-built assessment; lesson-only rules are not applicable", () => {
    const r = scoreAsset(goodAssessment, { nodes });
    expect(r.passed).toBe(true);
    for (const id of ["P3", "P4", "P5", "P6", "P9"] as RuleId[]) expect(byId(r, id).applicable).toBe(false);
  });
});

describe("pedagogy engine — each rule catches its violation", () => {
  const r = scoreAsset(badLesson, { nodes });
  it("fails overall", () => expect(r.passed).toBe(false));
  it("P1 flags the unobservable verb", () => {
    expect(byId(r, "P1").passed).toBe(false);
    expect(byId(r, "P1").evidence[0]).toMatch(/understand/);
  });
  it("P2 flags evaluate-level objective with only remember-level activity", () => expect(byId(r, "P2").score).toBe(0));
  it("P3 flags the over-long segment", () => expect(byId(r, "P3").fixes.some((f) => f.code === "P3.split_segment")).toBe(true));
  it("P4 flags the seductive detail", () => expect(byId(r, "P4").evidence.join()).toMatch(/fun fact/));
  it("P5 flags three text blocks in a row", () => expect(byId(r, "P5").passed).toBe(false));
  it("P6 requires worked example, fading and independent practice for procedures", () => {
    expect(byId(r, "P6").applicable).toBe(true);
    expect(byId(r, "P6").score).toBe(0);
  });
  it("P7 flags contentless and missing feedback", () => expect(byId(r, "P7").score).toBe(0));
  it("P8 flags all-of-the-above, too few options and the negative stem", () => {
    const ev = byId(r, "P8").evidence.join();
    expect(ev).toMatch(/all\/none of the above/);
    expect(ev).toMatch(/fewer than 3/);
    expect(ev).toMatch(/negative stem/);
  });
  it("P9 flags the missing spaced schedule", () => expect(byId(r, "P9").score).toBe(0));
  it("P10 flags the high reading grade", () => expect(byId(r, "P10").passed).toBe(false));
});

describe("rule details", () => {
  it("P6 is not applicable to concept-only lessons", () => {
    const r = scoreAsset({ ...goodLesson, node_ids: ["hazard-scan"] }, { nodes });
    expect(byId(r, "P6").applicable).toBe(false);
  });
  it("P9 wants the first review before the shortest half-life", () => {
    const r = scoreAsset({ ...goodLesson, reinforcement: { review_days: [30, 60] } }, { nodes });
    expect(byId(r, "P9").score).toBeCloseTo(0.7);
  });
  it("P8 flags a conspicuously long correct option", () => {
    const item = { ...goodAssessment.items[0]!, options: [
      { text: "Yes, because rear cameras have blind zones near the bumper and policy requires a walk-around every time", correct: true, feedback: "Correct — cameras have blind zones near the bumper, so walk around." },
      { text: "No", correct: false, feedback: "Cameras do not show everything near the bumper; walk around first." },
      { text: "Sometimes", correct: false, feedback: "The policy has no exceptions; walk around before every reverse." },
    ] };
    const r = scoreAsset({ ...goodAssessment, items: [item] }, { nodes });
    expect(byId(r, "P8").evidence.join()).toMatch(/conspicuously longest/);
  });
  it("house style thresholds are configurable", () => {
    const strict = scoreAsset(goodLesson, { nodes, style: { reading_grade_max: 1 } });
    expect(byId(strict, "P10").passed).toBe(false);
  });
});

describe("Flesch–Kincaid", () => {
  it("rates simple text low and dense text high", () => {
    expect(fleschKincaidGrade("The cat sat on the mat. The dog ran to the park. We had fun all day.")!).toBeLessThan(3);
    expect(fleschKincaidGrade("Organisational responsibilities encompass comprehensive situational evaluation methodologies and considerations regarding operational infrastructure.")!).toBeGreaterThan(16);
  });
});

describe("judges", () => {
  it("can lower but never raise a heuristic score", async () => {
    const lowering = await scoreAssetWithJudges(goodLesson, { P2: async () => ({ score: 0.5, evidence: ["item q1 is really Remember-level"] }) }, { nodes });
    const p2 = byId(lowering, "P2");
    expect(p2.score).toBe(0.5);
    expect(p2.method).toBe("heuristic+ai_judge");
    expect(p2.passed).toBe(false);
    const raising = await scoreAssetWithJudges(badLesson, { P7: async () => ({ score: 1, evidence: [] }) }, { nodes });
    expect(byId(raising, "P7").score).toBe(0);
  });
});

describe("catalogue", () => {
  it("every rule cites at least one source", () => {
    const cat = ruleCatalogue();
    expect(cat).toHaveLength(10);
    for (const r of cat) expect(r.citations.length).toBeGreaterThan(0);
  });
});
