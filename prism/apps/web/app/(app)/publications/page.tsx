"use client";
import Link from "next/link";
import { Card, Empty, ErrorBox, fmtDate, Loading, PageHeader } from "@/components/ui";
import { useApi, type Any } from "@/lib/api";

export default function Publications() {
  const { data, error } = useApi<Any[]>("/publications");
  return (
    <>
      <PageHeader title="Publications" subtitle="Immutable snapshots of approved pathways." />
      <ErrorBox error={error} />
      {!data ? <Loading /> : data.length === 0 ? <Empty>Nothing published yet.</Empty> : (
        <Card>
          <table className="w-full text-left text-sm">
            <thead className="text-muted"><tr><th className="py-1 font-medium">Pathway</th><th className="font-medium">Format</th><th className="font-medium">Published</th><th className="font-medium">Access</th></tr></thead>
            <tbody>
              {data.map((p) => (
                <tr key={p.id} className="border-t border-line">
                  <td className="py-2"><Link className="text-brand underline" href={`/pathways/${p.pathwayId}`}>{p.title}</Link></td>
                  <td>{p.kind === "hosted" ? "Hosted player" : "SCORM 1.2"}</td>
                  <td>{fmtDate(p.createdAt)}</td>
                  <td>{p.kind === "hosted" ? <Link className="text-brand underline" href={`/learn/${p.token}`}>Open</Link> : <a className="text-brand underline" href={`/api/proxy/publications/${p.id}/scorm.zip`}>Download .zip</a>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </>
  );
}
