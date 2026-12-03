"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useCan, useSession } from "@/components/session";
import { Badge, Card, ErrorBox, LinkButton, Loading, PageHeader, statusTone } from "@/components/ui";
import { useApi, type Any } from "@/lib/api";

export default function Overview() {
  const can = useCan();
  const { me } = useSession();
  const router = useRouter();
  const isLearnerOnly = !can("contract:view");
  useEffect(() => { if (isLearnerOnly) router.replace("/learn"); }, [isLearnerOnly, router]);
  const overview = useApi<Any[]>(can("analytics:view") ? "/analytics/overview" : null);
  const contracts = useApi<Any[]>(!can("analytics:view") && can("contract:view") ? "/contracts" : null);
  const approvals = useApi<Any[]>(can("approval:view") ? "/approvals" : null);
  if (isLearnerOnly) return <Loading />;
  const rows = overview.data ?? contracts.data?.map((c) => ({ id: c.id, title: c.title, status: c.status, kpi: c.kpiName, baseline: c.baseline, target: c.target, unit: c.kpiUnit })) ?? null;
  const mine = approvals.data?.filter((a) => a.canDecide) ?? [];

  return (
    <>
      <PageHeader title={`Welcome, ${me.user.name.split(" ")[0]}`} subtitle="Every piece of learning here traces back to a business outcome."
        actions={can("contract:edit") && <LinkButton variant="primary" href="/contracts/new">New outcome contract</LinkButton>} />
      {mine.length > 0 && (
        <p className="mb-4 rounded border border-amber-300 bg-amber-50 px-3 py-2 text-sm">
          <strong>{mine.length}</strong> approval{mine.length > 1 ? "s" : ""} waiting for you. <Link className="text-brand underline" href="/approvals">Review now</Link>
        </p>
      )}
      <Card title="Outcomes in flight">
        <ErrorBox error={overview.error ?? contracts.error} />
        {!rows ? <Loading /> : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-muted"><tr><th className="py-2 pr-4 font-medium">Contract</th><th className="pr-4 font-medium">Status</th><th className="pr-4 font-medium">KPI: baseline → target</th><th className="pr-4 font-medium">Pathways</th><th className="font-medium">Learners completed</th></tr></thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id} className="border-t border-line">
                    <td className="py-2 pr-4"><Link className="font-medium text-brand underline" href={`/contracts/${r.id}`}>{r.title}</Link></td>
                    <td className="pr-4"><Badge tone={statusTone(r.status)}>{r.status.replace(/_/g, " ")}</Badge></td>
                    <td className="pr-4">{r.kpi}: {r.baseline} → {r.target} {r.unit}</td>
                    <td className="pr-4">{r.pathways ?? "—"}</td>
                    <td>{r.enrolled !== undefined ? `${r.completed} / ${r.enrolled}` : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
      <Card title="How PRISM works" className="mt-4">
        <ol className="grid gap-3 text-sm md:grid-cols-5">
          {[["Analyse", "Write the business KPI as an outcome contract. The diagnosis interview checks whether training is even the fix."],
            ["Design", "Map the competencies into a versioned genome. Branch, review, merge."],
            ["Develop", "Generate lessons and checks. The Pedagogy Engine scores every asset against cited rules and revises."],
            ["Implement", "SME approves, then publish hosted or as SCORM 1.2. Every learner action becomes xAPI."],
            ["Evaluate", "Item analysis and mastery by genome node, against the contract's baseline."]].map(([h, t], i) => (
            <li key={h} className="rounded border border-line p-3"><p className="font-semibold">{i + 1}. {h}</p><p className="text-muted">{t}</p></li>
          ))}
        </ol>
      </Card>
    </>
  );
}
