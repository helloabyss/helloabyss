"use client";
import { useParams } from "next/navigation";
import { StubBanner } from "@/components/shell";
import { Card, ErrorBox, Loading, Meter, PageHeader } from "@/components/ui";
import { useApi, type Any } from "@/lib/api";

export default function Analytics() {
  const { id } = useParams<{ id: string }>();
  const { data, error } = useApi(`/analytics/pathways/${id}`);
  if (error) return <ErrorBox error={error} />;
  if (!data) return <Loading />;
  const { pathway, contract, funnel, mastery, items, uncovered, kirkpatrick } = data;
  const steps = [["Enrolled", funnel.enrolled], ["Started", funnel.started], ["Completed", funnel.completed], ["Passed", funnel.passed]] as const;

  return (
    <>
      <PageHeader title={`Analytics: ${pathway.title}`} crumbs={[{ href: `/pathways/${id}`, label: "Pathway" }]}
        subtitle={contract && <>Contract KPI: {contract.kpi} — baseline {contract.baseline}, target {contract.target} {contract.unit}</>} />
      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Funnel">
          <ul className="space-y-2">
            {steps.map(([label, n]) => (
              <li key={label} className="text-sm">
                <div className="flex justify-between"><span>{label}</span><span className="tabular-nums">{n}{funnel.enrolled ? ` (${Math.round((n / funnel.enrolled) * 100)}%)` : ""}</span></div>
                <div className="h-3 rounded bg-gray-200" aria-hidden><div className="h-3 rounded bg-brand" style={{ width: `${funnel.enrolled ? (n / funnel.enrolled) * 100 : 0}%` }} /></div>
              </li>
            ))}
          </ul>
        </Card>
        <Card title="Mastery by genome node (first attempts)">
          <table className="w-full text-left text-sm">
            <thead className="text-muted"><tr><th className="py-1 font-medium">Node</th><th className="font-medium">Correct</th><th className="font-medium">Mastered</th></tr></thead>
            <tbody>
              {mastery.map((m: Any) => (
                <tr key={m.nodeId} className="border-t border-line">
                  <td className="py-1.5">{m.title ?? m.nodeId}{m.critical && <span className="ml-1 text-xs font-semibold text-bad">critical</span>}</td>
                  <td><Meter value={m.correctRate} label={`Correct rate for ${m.title}`} /></td>
                  <td className="tabular-nums">{m.masteredLearners} / {m.learners}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {uncovered.length > 0 && <p className="mt-3 text-sm text-bad"><strong>Not assessed:</strong> {uncovered.map((u: Any) => u.title).join(", ")}. These genome nodes have no items, so mastery is unknown.</p>}
        </Card>
        <Card title="Item analysis" className="lg:col-span-2">
          <p className="mb-2 text-xs text-muted">Difficulty p = share correct on first attempt. Discrimination D = p(top 27%) − p(bottom 27%) by total score (shown when ≥ 10 learners). Negative D usually means a miskeyed or misleading item.</p>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-muted"><tr><th className="py-1 font-medium">Item</th><th className="font-medium">Node</th><th className="font-medium">n</th><th className="font-medium">p</th><th className="font-medium">D</th><th className="font-medium">Flag</th></tr></thead>
              <tbody>
                {items.map((i: Any) => (
                  <tr key={i.itemId} className="border-t border-line">
                    <td className="py-1.5"><code>{i.itemId}</code></td><td>{i.nodeId}</td><td className="tabular-nums">{i.n}</td>
                    <td className="tabular-nums">{i.difficulty.toFixed(2)}</td><td className="tabular-nums">{i.discrimination === null ? "—" : i.discrimination.toFixed(2)}</td>
                    <td className={i.flag ? "text-warn" : "text-muted"}>{i.flag ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
        <Card title="Kirkpatrick levels" className="lg:col-span-2">
          <dl className="grid gap-2 text-sm md:grid-cols-2">
            {Object.entries(kirkpatrick).map(([k, v]) => <div key={k}><dt className="font-medium uppercase">{k}</dt><dd className="text-muted">{v as string}</dd></div>)}
          </dl>
          <div className="mt-3"><StubBanner feature="ROI and KPI impact" phase={3}>Impact on the contract KPI is not computed yet; the baseline is stored so it can be.</StubBanner></div>
        </Card>
      </div>
    </>
  );
}
