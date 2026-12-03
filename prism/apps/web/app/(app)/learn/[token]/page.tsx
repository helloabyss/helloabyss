"use client";
import { useParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AssetView } from "@/components/asset";
import { Button, Card, ErrorBox, Loading, PageHeader } from "@/components/ui";
import { api, useApi, type Any } from "@/lib/api";

/** The hosted player. Every interaction is sent to the API, which builds and stores the xAPI statements. */
export default function Player() {
  const { token } = useParams<{ token: string }>();
  const { data, error } = useApi(`/player/${token}`);
  const [index, setIndex] = useState(0);
  const [result, setResult] = useState<Any>(null);
  const [err, setErr] = useState<string | null>(null);
  const experienced = useRef(new Set<number>());

  const send = async (events: object[]) => {
    try { return await api(`/player/${token}/events`, { body: { events } }); } catch (e) { setErr((e as Error).message); }
  };

  useEffect(() => {
    if (!data || experienced.current.has(index)) return;
    experienced.current.add(index);
    void send([{ type: "experienced", asset_index: index }]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, index]);

  if (error) return <ErrorBox error={error} />;
  if (!data) return <Loading />;
  const assets = data.assets as Any[];
  const a = assets[index]!;
  const last = index === assets.length - 1;

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title={data.publication.title} subtitle={`Part ${index + 1} of ${assets.length}: ${a.content.title}`} />
      <div className="mb-4 h-2 rounded bg-gray-200" role="progressbar" aria-valuenow={index + 1} aria-valuemin={1} aria-valuemax={assets.length} aria-label="Progress"><div className="h-2 rounded bg-brand" style={{ width: `${((index + 1) / assets.length) * 100}%` }} /></div>
      <ErrorBox error={err} />
      {result ? (
        <Card title="Finished">
          <p className="text-lg">You answered <strong>{result.correct} of {result.total}</strong> correctly on your first try ({Math.round(result.scaled * 100)}%).</p>
          <p className="mt-1">{result.passed ? "You passed. Well done." : `The pass mark is ${Math.round(data.publication.pass_mark * 100)}%. Review the parts you missed and try them again — later attempts still help you learn, but your score counts first tries.`}</p>
        </Card>
      ) : (
        <Card>
          <AssetView key={index} content={a.content} onAnswer={(itemId, i) => void send([{ type: "answered", asset_index: index, item_id: itemId, option_index: i }])} />
          <div className="mt-6 flex justify-between">
            <Button variant="secondary" onClick={() => setIndex(index - 1)} disabled={index === 0}>Back</Button>
            {last ? <Button onClick={async () => { const r = await send([{ type: "completed" }]); if (r) setResult(r.result); }}>Finish</Button>
              : <Button onClick={() => { setIndex(index + 1); window.scrollTo(0, 0); }}>Next</Button>}
          </div>
        </Card>
      )}
    </div>
  );
}
