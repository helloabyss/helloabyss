import { describe, expect, it } from "vitest";
import { firstAttempts, itemAnalysis, nodeMastery, type Answer } from "../src/modules/analytics";

const a = (userId: string, itemId: string, success: boolean, timestamp: number, nodeId = "n1"): Answer => ({ userId, itemId, nodeId, success, timestamp });

describe("evaluation maths", () => {
  it("keeps only each learner's first attempt per item, by time not by array order", () => {
    const xs = [a("u1", "q1", true, 20), a("u1", "q1", false, 10), a("u2", "q1", true, 5)];
    const f = firstAttempts(xs);
    expect(f).toHaveLength(2);
    expect(f.find((x) => x.userId === "u1")!.success).toBe(false);
  });

  it("difficulty p is the proportion correct on first attempts; retries do not inflate it", () => {
    const xs = [a("u1", "q1", false, 1), a("u1", "q1", true, 2), a("u2", "q1", true, 1), a("u3", "q1", true, 1), a("u4", "q1", false, 1)];
    const [s] = itemAnalysis(xs);
    expect(s!.n).toBe(4);
    expect(s!.difficulty).toBe(0.5);
    expect(s!.discrimination).toBeNull(); // < 10 learners
  });

  it("computes the upper–lower 27% discrimination index by hand-checkable example", () => {
    // 10 learners, totals across q1+q2. Ranking by total (ties by id): u0..u9.
    // k = round(10 × 0.27) = 3 → upper {u0,u1,u2}, lower {u7,u8,u9}.
    const xs: Answer[] = [];
    for (let i = 0; i < 10; i++) {
      const u = `u${i}`;
      xs.push(a(u, "q1", i < 6, 1)); // u0–u5 correct
      xs.push(a(u, "q2", i < 3 || i === 9, 1)); // u0–u2 and u9 correct
    }
    const stats = Object.fromEntries(itemAnalysis(xs).map((s) => [s.itemId, s]));
    // q1: upper 3/3, lower 0/3 → D = 1
    expect(stats.q1!.difficulty).toBe(0.6);
    expect(stats.q1!.discrimination).toBe(1);
    // q2: totals → u0–u2 = 2, u3–u5 = 1, u9 = 1, u6–u8 = 0. Ranked: u0,u1,u2,u3,u4,u5,u9,u6,u7,u8.
    // lower = {u6,u7,u8}: 0/3; upper 3/3 → D = 1.
    expect(stats.q2!.difficulty).toBe(0.4);
    expect(stats.q2!.discrimination).toBe(1);
    expect(stats.q2!.flag).toBeNull();
  });

  it("flags an item whose weakest learners outperform the strongest (a likely miskeyed answer)", () => {
    const xs: Answer[] = [];
    for (let i = 0; i < 12; i++) {
      xs.push(a(`u${String(i).padStart(2, "0")}`, "a", i < 8, 1));
      xs.push(a(`u${String(i).padStart(2, "0")}`, "b", i < 8, 1));
      xs.push(a(`u${String(i).padStart(2, "0")}`, "bad", i >= 8, 1));
    }
    const bad = itemAnalysis(xs).find((s) => s.itemId === "bad")!;
    expect(bad.discrimination!).toBeLessThan(0);
    expect(bad.flag).toMatch(/negative discrimination/);
  });

  it("node mastery: correct rate and learners at or above the threshold", () => {
    const xs = [
      a("u1", "q1", true, 1, "gap"), a("u1", "q2", true, 1, "gap"),
      a("u2", "q1", true, 1, "gap"), a("u2", "q2", false, 1, "gap"),
      a("u3", "q1", false, 1, "scan"),
    ];
    const m = Object.fromEntries(nodeMastery(xs).map((x) => [x.nodeId, x]));
    expect(m.gap).toMatchObject({ learners: 2, attempts: 4, correctRate: 0.75, masteredLearners: 1 });
    expect(m.scan).toMatchObject({ learners: 1, correctRate: 0, masteredLearners: 0 });
    expect(nodeMastery(xs)[0]!.nodeId).toBe("scan"); // weakest first
  });
});
