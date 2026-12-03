"use client";
import Link from "next/link";
import { useCan } from "@/components/session";
import { Badge, Card, Empty, ErrorBox, fmtDate, LinkButton, Loading, PageHeader, statusTone } from "@/components/ui";
import { useApi, type Any } from "@/lib/api";

export default function Contracts() {
  const can = useCan();
  const { data, error } = useApi<Any[]>("/contracts");
  return (
    <>
      <PageHeader title="Outcome contracts" subtitle="Each one names a KPI, a baseline and a target. Nothing gets built without one."
        actions={can("contract:edit") && <LinkButton variant="primary" href="/contracts/new">New outcome contract</LinkButton>} />
      <ErrorBox error={error} />
      {!data ? <Loading /> : data.length === 0 ? <Empty>No contracts yet.</Empty> : (
        <div className="grid gap-3">
          {data.map((c) => (
            <Card key={c.id}>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <Link href={`/contracts/${c.id}`} className="text-lg font-semibold text-brand underline">{c.title}</Link>
                  <p className="text-sm text-muted">{c.kpiName}: <strong className="text-ink">{c.baseline} → {c.target}</strong> {c.kpiUnit} by {fmtDate(c.deadline)} · {c.audience}</p>
                </div>
                <Badge tone={statusTone(c.status)}>{c.status.replace(/_/g, " ")}</Badge>
              </div>
            </Card>
          ))}
        </div>
      )}
    </>
  );
}
