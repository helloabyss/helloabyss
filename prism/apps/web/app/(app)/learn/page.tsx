"use client";
import Link from "next/link";
import { Badge, Card, Empty, ErrorBox, Loading, PageHeader, statusTone } from "@/components/ui";
import { useApi, type Any } from "@/lib/api";

export default function Learn() {
  const { data, error } = useApi<Any[]>("/player");
  return (
    <>
      <PageHeader title="My learning" subtitle="Short lessons built for your job. Each takes a few minutes on a phone." />
      <ErrorBox error={error} />
      {!data ? <Loading /> : data.length === 0 ? <Empty>Nothing assigned yet.</Empty> : (
        <div className="grid gap-3 md:grid-cols-2">
          {data.map((p) => (
            <Card key={p.id}>
              <Link href={`/learn/${p.token}`} className="text-lg font-semibold text-brand underline">{p.title}</Link>
              <p className="mt-1"><Badge tone={statusTone(p.enrollment?.status ?? "new")}>{p.enrollment ? p.enrollment.status.replace("_", " ") : "not started"}</Badge></p>
            </Card>
          ))}
        </div>
      )}
    </>
  );
}
