"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect } from "react";
import { useCan } from "@/components/session";
import { Badge, Button, Card, ErrorBox, LinkButton, Loading, Meter, PageHeader, statusTone } from "@/components/ui";
import { api, useAction, useApi, type Any } from "@/lib/api";

export default function PathwayPage() {
  const { id } = useParams<{ id: string }>();
  const can = useCan();
  const { data, error, reload } = useApi(`/pathways/${id}`);
  const act = useAction();
  const generating = data?.pathway.status.startsWith("generating");
  useEffect(() => { if (!generating) return; const t = setInterval(reload, 1500); return () => clearInterval(t); }, [generating, reload]);

  if (error) return <ErrorBox error={error} />;
  if (!data) return <Loading />;
  const { pathway, items, genomeNodes, publications } = data;
  const covered = new Set(items.flatMap((i: Any) => i.nodeIds));
  const allApproved = items.length > 0 && items.every((i: Any) => ["approved", "published"].includes(i.status));
  const publish = (kind: string) => act.run(async () => { await api(`/pathways/${id}/publications`, { body: { kind } }); await reload(); });
  const [done, total] = generating ? pathway.status.replace("generating:", "").split("/") : [];

  return (
    <>
      <PageHeader title={pathway.title} crumbs={[{ href: `/contracts/${pathway.contractId}`, label: "Contract" }, { href: `/genomes/${pathway.genomeId}`, label: "Genome" }]}
        subtitle={<>Built from genome commit <code>{pathway.builtFromCommitId.slice(0, 8)}</code></>}
        actions={<><Badge tone={statusTone(pathway.status)}>{pathway.status}</Badge>{can("analytics:view") && publications.length > 0 && <LinkButton href={`/analytics/${id}`}>Analytics</LinkButton>}</>} />
      <ErrorBox error={act.error} />
      {generating && <p role="status" className="mb-3 rounded border border-amber-300 bg-amber-50 px-3 py-2 text-sm">Generating asset {done} of {total}… each one is scored by the Pedagogy Engine and revised automatically before it appears.</p>}
      {pathway.status.startsWith("failed") && <ErrorBox error={pathway.status} />}

      <div className="grid gap-4 lg:grid-cols-3">
        <Card title="Learning assets" className="lg:col-span-2">
          <ol className="space-y-2">
            {items.map((it: Any, i: number) => (
              <li key={it.id} className="flex flex-wrap items-center justify-between gap-2 rounded border border-line p-3">
                <div>
                  <Link href={`/assets/${it.id}`} className="font-medium text-brand underline">{i + 1}. {it.title}</Link>
                  <p className="text-xs text-muted">{it.kind === "assessment" ? "Assessment" : "Micro-lesson"} · v{it.version?.version} ({it.version?.source.replace("_", " ")}){it.revisionRounds > 0 && ` · auto-revised ${it.revisionRounds}×`} · nodes: {it.nodeIds.join(", ")}</p>
                </div>
                <div className="flex items-center gap-3">
                  {it.report && <Meter value={it.report.overallScore} label={`Pedagogy score for ${it.title}`} />}
                  <Badge tone={statusTone(it.status)}>{it.status.replace("_", " ")}</Badge>
                </div>
              </li>
            ))}
          </ol>
        </Card>
        <div className="space-y-4">
          <Card title="Genome coverage">
            <p className="mb-2 text-sm">{covered.size} of {genomeNodes.length} nodes covered.</p>
            <ul className="space-y-1 text-sm">{genomeNodes.map((n: Any) => <li key={n.stable_id}>{covered.has(n.stable_id) ? "✓" : <span className="font-bold text-bad">✗ gap</span>} {n.title}</li>)}</ul>
          </Card>
          <Card title="Publish">
            {!allApproved && <p className="mb-2 text-sm text-muted">Every asset must be approved by an SME before publishing.</p>}
            {can("publication:create") && (
              <div className="flex flex-wrap gap-2">
                <Button onClick={() => publish("hosted")} disabled={!allApproved || act.busy}>Publish to hosted player</Button>
                <Button variant="secondary" onClick={() => publish("scorm12")} disabled={!allApproved || act.busy}>Build SCORM 1.2 package</Button>
              </div>
            )}
            {publications.length > 0 && (
              <ul className="mt-3 space-y-1 text-sm">
                {publications.map((p: Any) => (
                  <li key={p.id}>{p.kind === "hosted" ? <>Hosted: <Link className="text-brand underline" href={`/learn/${p.token}`}>open player</Link></> : <>SCORM 1.2: <a className="text-brand underline" href={`/api/proxy/publications/${p.id}/scorm.zip`}>download .zip</a></>}</li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </>
  );
}
