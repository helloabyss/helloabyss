"use client";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { useCan } from "@/components/session";
import { Badge, Button, Card, Empty, ErrorBox, fmtDate, fmtDateTime, inputCls, Loading, PageHeader, statusTone } from "@/components/ui";
import { api, useAction, useApi, type Any } from "@/lib/api";

const CELLS = ["information", "resources", "incentives", "knowledge", "capacity", "motives"] as const;

function BemGrid({ state, labels, primary }: { state: Any; labels: Record<string, string>; primary?: string }) {
  return (
    <div>
      <p className="mb-2 text-xs text-muted">Gilbert's Behavior Engineering Model — environment (top row) vs. individual (bottom row). Bars show how strongly each cell contributes to the gap.</p>
      <ul className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        {CELLS.map((c) => {
          const s = state?.[c] ?? { score: 0, evidence: 0 };
          return (
            <li key={c} className={`rounded border p-2 ${c === primary ? "border-brand bg-indigo-50" : "border-line"}`}>
              <p className="text-sm font-medium">{labels[c] ?? c}{c === primary && <span className="ml-1 text-xs text-brand-dark">(primary)</span>}</p>
              <div className="mt-1 h-2 rounded bg-gray-200" aria-hidden><div className="h-2 rounded bg-brand" style={{ width: `${Math.round(s.score * 100)}%` }} /></div>
              <p className="mt-1 text-xs text-muted">{Math.round(s.score * 100)}% · {s.evidence} answer{s.evidence === 1 ? "" : "s"}</p>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export default function ContractPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const can = useCan();
  const { data, error, reload } = useApi(`/contracts/${id}`);
  const act = useAction();
  const [free, setFree] = useState("");
  const [current, setCurrent] = useState<Any>(null);

  if (error) return <ErrorBox error={error} />;
  if (!data) return <Loading />;
  const { contract: c, behaviors, diagnosis, genome, pathways, approvals, cellLabels } = data;
  const session = diagnosis?.session;
  const active = session?.status === "active";
  const question = current ?? (active ? session.currentQuestion : null);
  const outcome = c.diagnosisSummary;
  const canDiagnose = can("diagnosis:run") && ["draft", "diagnosing", "proposed"].includes(c.status);

  const start = () => act.run(async () => { const r = await api(`/contracts/${id}/diagnosis/start`, { body: {} }); setCurrent(r.question); await reload(); });
  const answer = (option_index?: number) => act.run(async () => {
    const r = await api(`/contracts/${id}/diagnosis/answer`, { body: { option_index, answer: option_index === undefined ? free : "" } });
    setFree(""); setCurrent(r.done ? null : r.next); await reload();
  });
  const propose = () => act.run(async () => { await api(`/contracts/${id}/propose`, { body: {} }); await reload(); });
  const closeNT = () => act.run(async () => { await api(`/contracts/${id}/close-not-training`, { body: {} }); await reload(); });
  const draftGenome = () => act.run(async () => { const r = await api(`/contracts/${id}/genome`, { body: {} }); router.push(`/genomes/${r.genome.id}`); });

  return (
    <>
      <PageHeader title={c.title} crumbs={[{ href: "/contracts", label: "Contracts" }]}
        subtitle={<>{c.kpiName}: <strong className="text-ink">{c.baseline} → {c.target}</strong> {c.kpiUnit} by {fmtDate(c.deadline)}</>}
        actions={<Badge tone={statusTone(c.status)}>{c.status.replace(/_/g, " ")}</Badge>} />
      <ErrorBox error={act.error} />

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <Card title="Performance-gap diagnosis" actions={canDiagnose && !active && <Button variant={outcome ? "secondary" : "primary"} onClick={start} disabled={act.busy}>{outcome ? "Re-run diagnosis" : "Start diagnosis"}</Button>}>
            {!session && <Empty>Before anything is built, PRISM asks whether training can actually move this KPI. Most performance problems are not knowledge problems.</Empty>}
            {session && (
              <>
                <ol className="space-y-3" aria-label="Interview transcript">
                  {diagnosis.turns.map((t: Any) => (
                    <li key={t.id} className="text-sm">
                      <p className="font-medium">Q{t.seq}. {t.question.text}</p>
                      <p className="mt-0.5 border-l-2 border-line pl-2 text-muted">{t.answer}</p>
                    </li>
                  ))}
                </ol>
                {active && question && (
                  <div className="mt-4 rounded border border-brand/40 bg-indigo-50/50 p-3" aria-live="polite">
                    <p className="font-semibold">{question.text}</p>
                    {question.why && <p className="mt-1 text-xs text-muted">Why we ask: {question.why}</p>}
                    <div className="mt-3 flex flex-col gap-2">
                      {question.options.map((o: string, i: number) => (
                        <Button key={o} variant="secondary" className="justify-start text-left" onClick={() => answer(i)} disabled={act.busy}>{o}</Button>
                      ))}
                    </div>
                    <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (free.trim()) void answer(); }}>
                      <label htmlFor="free" className="sr-only">Answer in your own words</label>
                      <input id="free" className={inputCls} placeholder="…or answer in your own words" value={free} onChange={(e) => setFree(e.target.value)} />
                      <Button type="submit" disabled={act.busy || !free.trim()}>Send</Button>
                    </form>
                  </div>
                )}
                <div className="mt-4"><BemGrid state={session.bemState} labels={cellLabels} primary={outcome?.primary_cause} /></div>
              </>
            )}
          </Card>

          {outcome && (
            <Card title="Diagnosis outcome">
              <div className={`rounded border p-3 ${outcome.training_is_fix ? "border-green-300 bg-green-50" : "border-red-300 bg-red-50"}`}>
                <p className="font-semibold">{outcome.training_is_fix ? (outcome.mixed ? "Training is part of the fix — but not all of it." : "Training is the right fix.") : "Training is NOT the fix."}</p>
                <p className="mt-1 text-sm">{outcome.recommendation}</p>
                <p className="mt-1 text-xs text-muted">Confidence {Math.round(outcome.confidence * 100)}% · primary cause: {cellLabels[outcome.primary_cause]}</p>
              </div>
              {outcome.non_training_actions.length > 0 && (
                <>
                  <h3 className="mt-4 text-sm font-semibold">Non-training actions to take{outcome.training_is_fix ? " alongside training" : ""}</h3>
                  <ul className="mt-1 list-disc space-y-1 pl-5 text-sm">{outcome.non_training_actions.map((a: Any) => <li key={a.cell + a.action}><strong>{cellLabels[a.cell]}:</strong> {a.action}</li>)}</ul>
                </>
              )}
              <div className="mt-4 flex flex-wrap gap-2">
                {c.status === "diagnosing" && outcome.training_is_fix && can("contract:propose") && <Button onClick={propose} disabled={act.busy}>Submit for executive sign-off</Button>}
                {c.status === "diagnosing" && !outcome.training_is_fix && can("contract:propose") && <Button variant="danger" onClick={closeNT} disabled={act.busy}>Close contract: recommend non-training fix</Button>}
              </div>
              <p className="mt-3 text-xs text-muted">The routing rule is fixed and inspectable: training is recommended only when the knowledge cell is ≥ 50% and within 10 points of the strongest cell. The AI scores the answers; it does not decide.</p>
            </Card>
          )}
        </div>

        <div className="space-y-4">
          <Card title="Target behaviours">
            <ul className="list-disc space-y-1 pl-5 text-sm">{behaviors.map((b: Any) => <li key={b.id}>{b.description}</li>)}</ul>
          </Card>
          <Card title="Context">
            <dl className="space-y-2 text-sm">
              <div><dt className="text-muted">Audience</dt><dd>{c.audience}{c.audienceSize ? ` (~${c.audienceSize})` : ""}</dd></div>
              {c.businessContext && <div><dt className="text-muted">Business context</dt><dd>{c.businessContext}</dd></div>}
              {c.constraints?.length > 0 && <div><dt className="text-muted">Constraints</dt><dd><ul className="list-disc pl-5">{c.constraints.map((x: string) => <li key={x}>{x}</li>)}</ul></dd></div>}
            </dl>
          </Card>
          <Card title="Design & delivery">
            {genome ? <p className="text-sm">Competency genome: <Link className="text-brand underline" href={`/genomes/${genome.id}`}>{genome.title}</Link></p>
              : c.status === "signed" ? (can("genome:edit") ? <Button onClick={draftGenome} disabled={act.busy}>{act.busy ? "Drafting…" : "Draft competency genome"}</Button> : <p className="text-sm text-muted">Awaiting a designer.</p>)
              : <p className="text-sm text-muted">Design starts once the contract is signed.</p>}
            {pathways.length > 0 && (
              <ul className="mt-3 space-y-1 text-sm">{pathways.map((p: Any) => <li key={p.id}>Pathway: <Link className="text-brand underline" href={`/pathways/${p.id}`}>{p.title}</Link> <Badge tone={statusTone(p.status)}>{p.status}</Badge></li>)}</ul>
            )}
          </Card>
          {approvals.length > 0 && (
            <Card title="Sign-off history">
              <ul className="space-y-2 text-sm">{approvals.map((a: Any) => <li key={a.id}><Badge tone={statusTone(a.status)}>{a.status}</Badge> {fmtDateTime(a.createdAt)}{a.comment && <p className="text-muted">“{a.comment}”</p>}</li>)}</ul>
            </Card>
          )}
        </div>
      </div>
    </>
  );
}
