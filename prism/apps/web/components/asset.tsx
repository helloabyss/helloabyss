"use client";
import { useState } from "react";
import type { Any } from "@/lib/api";
import { Button } from "./ui";

/** Shows SME placeholders (from the offline provider) loudly instead of hiding them. */
function Text({ children }: { children: string }) {
  const parts = children.split(/(\[SME to supply[^\]]*\])/g);
  return <>{parts.map((p, i) => (p.startsWith("[SME to supply") ? <mark key={i} className="rounded bg-amber-200 px-1 text-warn">{p}</mark> : p))}</>;
}

export function Question({ item, onAnswer, reveal = false }: { item: Any; onAnswer?: (i: number, correct: boolean) => void; reveal?: boolean }) {
  const [chosen, setChosen] = useState<number | null>(null);
  const done = chosen !== null;
  return (
    <fieldset className="rounded border border-line p-3">
      <legend className="px-1 text-sm font-semibold"><Text>{item.stem}</Text></legend>
      <div className="mt-1 space-y-1.5">
        {item.options.map((o: Any, i: number) => {
          const show = reveal || done;
          const tone = show && o.correct ? "border-green-600 bg-green-50" : show && chosen === i ? "border-red-600 bg-red-50" : "border-line";
          return (
            <div key={i}>
              <button type="button" disabled={done || reveal || !onAnswer} onClick={() => { setChosen(i); onAnswer?.(i, o.correct); }}
                className={`w-full rounded border px-3 py-1.5 text-left text-sm ${tone} disabled:cursor-default`} aria-pressed={chosen === i}>
                <Text>{o.text}</Text>{show && o.correct && <span className="ml-2 text-xs font-semibold text-ok">✓ correct</span>}
              </button>
              {show && (chosen === i || reveal) && o.feedback && <p className="ml-3 mt-1 text-xs text-muted" role={done ? "status" : undefined}><Text>{o.feedback}</Text></p>}
            </div>
          );
        })}
      </div>
      <p className="mt-2 text-xs text-muted">Genome node: <code>{item.node_id}</code> · {item.bloom_level}</p>
    </fieldset>
  );
}

function Retrieval({ b }: { b: Any }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="rounded border-l-4 border-brand bg-indigo-50/60 p-3">
      <p className="text-sm font-semibold">Retrieval practice: <Text>{b.prompt}</Text></p>
      <Button variant="ghost" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? "Hide" : "Show"} model answer</Button>
      {open && <p className="text-sm"><Text>{b.model_answer}</Text></p>}
    </div>
  );
}

function Faded({ b }: { b: Any }) {
  const [shown, setShown] = useState(false);
  return (
    <div className="rounded border border-line p-3">
      <p className="text-sm font-semibold">Try it — fill the gaps: <Text>{b.title.replace(/\s+—\s+your turn$/i, "")}</Text></p>
      <ol className="mt-1 list-decimal space-y-1 pl-5 text-sm">
        {b.steps.map((s: Any, i: number) => <li key={i}>{s.blank && !shown ? <span className="rounded border border-dashed border-line px-2 text-muted">What goes here?</span> : <Text>{s.text}</Text>}</li>)}
      </ol>
      <Button variant="ghost" onClick={() => setShown(!shown)}>{shown ? "Hide" : "Reveal"} missing steps</Button>
    </div>
  );
}

export function AssetView({ content, onAnswer, reveal }: { content: Any; onAnswer?: (itemId: string, i: number, correct: boolean) => void; reveal?: boolean }) {
  return (
    <article className="space-y-4">
      <div>
        <h3 className="text-sm font-semibold text-muted">By the end you will be able to:</h3>
        <ul className="list-disc pl-5 text-sm">{content.objectives.map((o: Any, i: number) => <li key={i}><Text>{o.text}</Text> <span className="text-xs text-muted">({o.bloom_level})</span></li>)}</ul>
      </div>
      {content.kind === "assessment"
        ? content.items.map((it: Any) => <Question key={it.id} item={it} reveal={reveal} onAnswer={onAnswer && ((i, c) => onAnswer(it.id, i, c))} />)
        : content.blocks.map((b: Any, i: number) => {
            switch (b.type) {
              case "text": return <section key={i}>{b.heading && <h3 className="font-semibold"><Text>{b.heading}</Text></h3>}{b.body.split(/\n\n+/).map((p: string, k: number) => <p key={k} className="mt-1 text-sm"><Text>{p}</Text></p>)}</section>;
              case "worked_example": return <div key={i} className="rounded border border-line bg-panel p-3"><p className="text-sm font-semibold">Worked example: <Text>{b.title}</Text></p><ol className="mt-1 list-decimal pl-5 text-sm">{b.steps.map((s: string, k: number) => <li key={k}><Text>{s}</Text></li>)}</ol></div>;
              case "faded_example": return <Faded key={i} b={b} />;
              case "retrieval": return <Retrieval key={i} b={b} />;
              case "question": return <Question key={i} item={b.item} reveal={reveal} onAnswer={onAnswer && ((k, c) => onAnswer(b.item.id, k, c))} />;
              case "summary": return <div key={i} className="rounded border border-line p-3"><p className="text-sm font-semibold">Key points</p><ul className="list-disc pl-5 text-sm">{b.points.map((p: string, k: number) => <li key={k}><Text>{p}</Text></li>)}</ul></div>;
              default: return null;
            }
          })}
      {content.reinforcement?.review_days?.length > 0 && <p className="text-xs text-muted">Spaced review planned at day {content.reinforcement.review_days.join(", ")} after completion.</p>}
    </article>
  );
}

export function PedagogyReport({ report, rules }: { report: Any; rules: Any[] }) {
  const byId = Object.fromEntries(rules.map((r) => [r.id, r]));
  return (
    <div>
      <p className="mb-2 text-sm">Overall <strong>{Math.round(report.overall_score * 100)}%</strong> — {report.passed ? <span className="text-ok">passes</span> : <span className="text-bad">does not pass</span>} (engine v{report.engine_version}).</p>
      <ul className="space-y-2">
        {report.results.map((r: Any) => {
          const rule = byId[r.rule_id];
          return (
            <li key={r.rule_id} className={`rounded border p-2 text-sm ${!r.applicable ? "border-line opacity-70" : r.passed ? "border-green-300" : "border-red-300 bg-red-50/40"}`}>
              <details>
                <summary className="cursor-pointer">
                  <strong>{r.rule_id}</strong> {r.name} — {!r.applicable ? "not applicable" : r.passed ? <span className="text-ok">pass</span> : <span className="text-bad">fail</span>} ({Math.round(r.score * 100)}%){r.method !== "heuristic" && <span className="ml-1 text-xs text-muted">[{r.method}]</span>}
                </summary>
                {rule && <p className="mt-1 text-muted">{rule.principle}</p>}
                {r.evidence.length > 0 && <ul className="mt-1 list-disc pl-5">{r.evidence.map((e: string, i: number) => <li key={i}>{e}</li>)}</ul>}
                {r.fixes.length > 0 && <><p className="mt-1 font-medium">Suggested fixes</p><ul className="list-disc pl-5">{r.fixes.map((f: Any, i: number) => <li key={i}>{f.message}</li>)}</ul></>}
                {rule && <p className="mt-1 text-xs text-muted">Source: {rule.citations.join(" · ")}</p>}
              </details>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
