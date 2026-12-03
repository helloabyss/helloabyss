"use client";
import Link from "next/link";
import { useState } from "react";
import { Badge, Button, Card, Empty, ErrorBox, fmtDateTime, inputCls, Loading, PageHeader, statusTone } from "@/components/ui";
import { api, useAction, useApi, type Any } from "@/lib/api";

const KIND: Record<string, string> = { contract: "Contract sign-off", genome_merge: "Genome merge into main", asset: "Asset publish review" };

function subjectLink(a: Any) {
  if (a.subjectType === "contract") return `/contracts/${a.subjectId}`;
  if (a.subjectType === "genome_merge") return `/genomes/${a.subjectId}`;
  return `/assets/${a.subjectId}`;
}

function Row({ a, onDone }: { a: Any; onDone: () => void }) {
  const [comment, setComment] = useState("");
  const act = useAction();
  const decide = (decision: string) => act.run(async () => { await api(`/approvals/${a.id}/decide`, { body: { decision, comment: comment || undefined } }); onDone(); });
  const p = a.payload ?? {};
  return (
    <Card>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-xs uppercase tracking-wide text-muted">{KIND[a.subjectType]}</p>
          <Link href={subjectLink(a)} className="font-semibold text-brand underline">{p.title ?? (p.source ? `${p.source} → ${p.target}` : a.subjectId)}</Link>
          <p className="text-sm text-muted">Requested by {a.requesterName ?? "unknown"} · {fmtDateTime(a.createdAt)}</p>
          {p.kind && <p className="text-sm">Merge type: {String(p.kind).replace("_", "-")}{p.note && <> · “{p.note}”</>}</p>}
          {p.score !== undefined && p.score !== null && <p className="text-sm">Pedagogy score {Math.round(p.score * 100)}% {p.passed ? "(passes)" : <strong className="text-bad">(does not pass)</strong>}</p>}
          {p.override_reason && <p className="text-sm text-warn">Designer's override reason: {p.override_reason}</p>}
        </div>
        <Badge tone={statusTone(a.status)}>{a.status}</Badge>
      </div>
      {a.status === "pending" && (a.canDecide ? (
        <div className="mt-3 flex flex-wrap items-end gap-2">
          <label htmlFor={`c-${a.id}`} className="sr-only">Comment</label>
          <input id={`c-${a.id}`} className={`${inputCls} max-w-md`} placeholder="Comment (optional)" value={comment} onChange={(e) => setComment(e.target.value)} />
          <Button onClick={() => decide("approved")} disabled={act.busy}>Approve</Button>
          <Button variant="danger" onClick={() => decide("rejected")} disabled={act.busy}>Reject</Button>
        </div>
      ) : <p className="mt-2 text-xs text-muted">You can't decide this one — either your role doesn't allow it, or you requested it (separation of duties).</p>)}
      {a.comment && <p className="mt-2 text-sm text-muted">Decision comment: “{a.comment}”</p>}
      <ErrorBox error={act.error} />
    </Card>
  );
}

export default function Approvals() {
  const [status, setStatus] = useState("pending");
  const { data, error, reload } = useApi<Any[]>(`/approvals?status=${status}`);
  return (
    <>
      <PageHeader title="Approvals" subtitle="The human gates: contract sign-off, genome merges, and asset publishing." />
      <div className="mb-3 flex gap-2" role="group" aria-label="Filter">
        {["pending", "approved", "rejected", "all"].map((s) => <Button key={s} variant={s === status ? "primary" : "secondary"} aria-pressed={s === status} onClick={() => setStatus(s)}>{s}</Button>)}
      </div>
      <ErrorBox error={error} />
      {!data ? <Loading /> : data.length === 0 ? <Empty>Nothing here.</Empty> : <div className="space-y-3">{data.map((a) => <Row key={a.id} a={a} onDone={reload} />)}</div>}
    </>
  );
}
