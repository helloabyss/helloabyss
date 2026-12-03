import { describe, expect, it } from "vitest";
import { buildStatement, extensionIris, validateStatement, VERBS } from "../src";

const base = "https://prism.example/t/northline";

describe("xAPI statement generation", () => {
  it("builds a valid 'answered' statement with choice interaction and PRISM extensions", () => {
    const s = buildStatement({
      base, userId: "u-123", verb: "answered",
      activity: { path: "pathway/p1/asset/a1/item/q1", type: "question", name: "Reversing Q1" },
      parentPath: "pathway/p1/asset/a1",
      registration: "3f1c2a9e-0b1d-4c55-9a43-2d3a1f6b7c88",
      genomeNodeId: "reversing-goal", contractId: "c-1", bloomLevel: "apply",
      choices: [{ id: "o0", text: "Walk around" }, { id: "o1", text: "Use mirrors" }],
      correctChoiceId: "o0",
      result: { success: true, response: "o0", score: { scaled: 1, raw: 1, min: 0, max: 1 } },
    });
    expect(s.version).toBe("1.0.3");
    expect(s.verb.id).toBe(VERBS.answered);
    expect(s.actor).toEqual({ objectType: "Agent", account: { homePage: base, name: "u-123" } });
    expect(s.object.definition?.interactionType).toBe("choice");
    expect(s.object.definition?.correctResponsesPattern).toEqual(["o0"]);
    expect(s.context?.extensions?.[extensionIris(base).genomeNode]).toBe("reversing-goal");
    expect(s.context?.contextActivities?.parent?.[0]?.id).toBe(`${base}/activities/pathway/p1/asset/a1`);
    expect(validateStatement(s).ok).toBe(true);
  });

  it("never puts an email address in the actor", () => {
    const s = buildStatement({ base, userId: "u-1", verb: "completed", activity: { path: "x", type: "lesson", name: "L" } });
    expect(JSON.stringify(s.actor)).not.toMatch(/@|mailto/);
  });

  it("rejects an agent with two identifiers", () => {
    const s = buildStatement({ base, userId: "u-1", verb: "completed", activity: { path: "x", type: "lesson", name: "L" } });
    const bad = { ...s, actor: { ...s.actor, mbox: "mailto:a@b.c" } };
    const r = validateStatement(bad);
    expect(r.ok).toBe(false);
  });

  it("rejects out-of-range scores and relative IRIs", () => {
    const s = buildStatement({ base, userId: "u-1", verb: "passed", activity: { path: "x", type: "assessment", name: "A" } });
    expect(validateStatement({ ...s, result: { score: { scaled: 1.5 } } }).ok).toBe(false);
    expect(validateStatement({ ...s, result: { score: { raw: 11, min: 0, max: 10 } } }).ok).toBe(false);
    expect(validateStatement({ ...s, verb: { id: "answered", display: { "en-US": "answered" } } }).ok).toBe(false);
  });

  it("assigns unique UUIDs", () => {
    const a = buildStatement({ base, userId: "u", verb: "experienced", activity: { path: "x", type: "lesson", name: "L" } });
    const b = buildStatement({ base, userId: "u", verb: "experienced", activity: { path: "x", type: "lesson", name: "L" } });
    expect(a.id).not.toBe(b.id);
  });
});
