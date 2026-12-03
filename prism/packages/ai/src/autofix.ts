/**
 * Structural auto-revision: mechanical fixes the engine's hints make safe
 * (insert a recall prompt, attach a spaced schedule, split a long segment,
 * add a faded example from an existing worked example). Content problems —
 * vague objectives, thin feedback — are NOT faked here; they go to the model
 * reviser or to a human.
 */
import type { FixHint, LearningAsset, MicroLesson, PedagogyReport } from "@prism/pedagogy-engine";
import { reviewDays } from "./deterministic";

const firstSentence = (s: string) => (s.match(/^[^.!?]+[.!?]/)?.[0] ?? s).trim();

export function structuralAutofix(asset: LearningAsset, report: PedagogyReport, halfLives: number[]): { asset: LearningAsset; applied: string[] } {
  if (asset.kind !== "micro_lesson") return { asset, applied: [] };
  const a: MicroLesson = structuredClone(asset);
  const applied: string[] = [];
  const hints: FixHint[] = report.results.flatMap((r) => r.fixes);

  // Split long segments (process from the end so indexes stay valid).
  const splits = hints.filter((h) => h.code === "P3.split_segment" && typeof h.target === "number").map((h) => h.target as number).sort((x, y) => y - x);
  for (const i of splits) {
    const b = a.blocks[i];
    if (b?.type !== "text") continue;
    const parts = b.body.split(/(?<=[.!?])\s+/);
    if (parts.length < 2) continue;
    const mid = Math.ceil(parts.length / 2);
    a.blocks.splice(i, 1, { ...b, body: parts.slice(0, mid).join(" ") }, { type: "text", body: parts.slice(mid).join(" ") });
    applied.push(`split block ${i + 1}`);
  }

  // Insert retrieval prompts wherever text runs too long.
  if (hints.some((h) => h.code === "P5.insert_retrieval")) {
    const out: MicroLesson["blocks"] = [];
    let run = 0;
    for (const b of a.blocks) {
      if (b.type === "text" && run === 2) {
        const prev = [...out].reverse().find((x) => x.type === "text");
        out.push({ type: "retrieval", prompt: "Pause and recall: what was the key point of the last section?", model_answer: prev && prev.type === "text" ? firstSentence(prev.body) : "See the section above." });
        applied.push("inserted retrieval prompt");
        run = 0;
      }
      out.push(b);
      run = b.type === "text" ? run + 1 : b.type === "retrieval" || b.type === "question" ? 0 : run;
    }
    if (!out.some((b) => b.type === "retrieval" || b.type === "question")) {
      const t = out.find((x) => x.type === "text");
      out.push({ type: "retrieval", prompt: "Without looking back, state the main point of this lesson.", model_answer: t && t.type === "text" ? firstSentence(t.body) : "See above." });
      applied.push("inserted retrieval prompt");
    }
    a.blocks = out;
  }

  // Add a faded example derived from the first worked example.
  if (hints.some((h) => h.code === "P6.add_faded_example")) {
    const wi = a.blocks.findIndex((b) => b.type === "worked_example");
    const w = a.blocks[wi];
    if (w?.type === "worked_example") {
      a.blocks.splice(wi + 1, 0, { type: "faded_example", title: `${w.title} — your turn`, steps: w.steps.map((text, i) => ({ text, blank: i % 2 === 1 })) });
      applied.push("added faded example");
    }
  }

  if (hints.some((h) => h.code === "P9.add_schedule")) {
    const h = halfLives.length ? Math.min(...halfLives) : 30;
    a.reinforcement = { review_days: reviewDays(h) };
    applied.push(`attached spaced schedule ${a.reinforcement.review_days.join("/")} days`);
  }
  return { asset: a, applied };
}
