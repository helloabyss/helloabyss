"use client";
import "@xyflow/react/dist/style.css";
import { Background, Controls, MarkerType, ReactFlow, type Connection, type Edge, type Node } from "@xyflow/react";
import { useParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { useCan } from "@/components/session";
import { Badge, Button, Card, Empty, ErrorBox, Field, fmtDateTime, inputCls, Loading, PageHeader } from "@/components/ui";
import { api, useAction, useApi, type Any } from "@/lib/api";

const KINDS = ["concept", "procedure", "decision", "soft_skill"];
const BLOOM = ["remember", "understand", "apply", "analyze", "evaluate", "create"];

/** Layered layout: a node's column is the length of its longest prerequisite chain. */
function layout(content: Any) {
  const prereq = content.edges.filter((e: Any) => e.kind === "prerequisite");
  const level = new Map<string, number>();
  const depth = (id: string, seen = new Set<string>()): number => {
    if (level.has(id)) return level.get(id)!;
    if (seen.has(id)) return 0;
    seen.add(id);
    const parents = prereq.filter((e: Any) => e.to === id).map((e: Any) => e.from);
    const d = parents.length ? 1 + Math.max(...parents.map((p: string) => depth(p, seen))) : 0;
    level.set(id, d);
    return d;
  };
  const rows = new Map<number, number>();
  const pos: Record<string, { x: number; y: number }> = {};
  for (const n of content.nodes) {
    const l = depth(n.stable_id);
    const r = rows.get(l) ?? 0;
    rows.set(l, r + 1);
    pos[n.stable_id] = { x: l * 270, y: r * 120 };
  }
  return pos;
}

function heat(assets: number) {
  if (assets === 0) return { bg: "#fef2f2", border: "#b91c1c", label: "No assets — gap" };
  if (assets === 1) return { bg: "#fffbeb", border: "#b45309", label: "1 asset" };
  return { bg: "#f0fdf4", border: "#15803d", label: `${assets} assets` };
}

export default function GenomePage() {
  const { id } = useParams<{ id: string }>();
  const can = useCan();
  const g = useApi(`/genomes/${id}`);
  const [branch, setBranch] = useState("main");
  const b = useApi(`/genomes/${id}/branches/${encodeURIComponent(branch)}`);
  const [draft, setDraft] = useState<Any>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [tab, setTab] = useState<"graph" | "list" | "changes" | "history">("graph");
  const [message, setMessage] = useState("");
  const [positions, setPositions] = useState<Record<string, { x: number; y: number }>>({});
  const act = useAction();

  useEffect(() => { if (b.data) { setDraft(structuredClone(b.data.content)); setPositions(layout(b.data.content)); setSelected(null); } }, [b.data]);

  const editable = can("genome:edit") && b.data && !b.data.branch.isProtected;
  const dirty = draft && b.data && JSON.stringify(draft) !== JSON.stringify(b.data.content);
  const coverage = useMemo(() => Object.fromEntries((b.data?.coverage ?? []).map((c: Any) => [c.stable_id, c.assets])), [b.data]);

  const nodes: Node[] = useMemo(() => (draft?.nodes ?? []).map((n: Any) => {
    const h = heat(coverage[n.stable_id] ?? 0);
    return {
      id: n.stable_id, position: positions[n.stable_id] ?? { x: 0, y: 0 },
      data: { label: <div className="text-left"><p className="text-[11px] uppercase tracking-wide text-gray-600">{n.kind.replace("_", " ")} · {n.bloom_level}{n.critical ? " · ★ critical" : ""}</p><p className="text-sm font-semibold leading-tight">{n.title}</p><p className="text-[11px] text-gray-700">{h.label}</p></div> },
      style: { background: h.bg, border: `${n.critical ? 3 : 1.5}px solid ${selected === n.stable_id ? "#3b4cca" : h.border}`, borderRadius: 8, width: 220, padding: 8 },
    };
  }), [draft, positions, coverage, selected]);
  const edges: Edge[] = useMemo(() => (draft?.edges ?? []).map((e: Any) => ({
    id: `${e.from}->${e.to}`, source: e.from, target: e.to, animated: false,
    style: e.kind === "related" ? { strokeDasharray: "4 4" } : undefined,
    markerEnd: e.kind === "prerequisite" ? { type: MarkerType.ArrowClosed } : undefined,
  })), [draft]);

  if (g.error) return <ErrorBox error={g.error} />;
  if (!g.data || !b.data || !draft) return <Loading />;
  const { genome, branches, contract, pendingMerges } = g.data;
  const node = draft.nodes.find((n: Any) => n.stable_id === selected);
  const setNode = (patch: Any) => setDraft({ ...draft, nodes: draft.nodes.map((n: Any) => (n.stable_id === selected ? { ...n, ...patch } : n)) });

  const onConnect = (c: Connection) => {
    if (!editable || !c.source || !c.target || c.source === c.target) return;
    if (draft.edges.some((e: Any) => e.from === c.source && e.to === c.target)) return;
    setDraft({ ...draft, edges: [...draft.edges, { from: c.source, to: c.target, kind: "prerequisite" }] });
  };
  const commit = () => act.run(async () => {
    await api(`/genomes/${id}/branches/${encodeURIComponent(branch)}/commits`, { body: { content: draft, message, expected_head: b.data.commit.id } });
    setMessage(""); await b.reload(); await g.reload();
  });

  return (
    <>
      <PageHeader title={genome.title} crumbs={[{ href: "/contracts", label: "Contracts" }, { href: `/contracts/${contract.id}`, label: contract.title }]}
        subtitle="The competency genome: what this audience must know and do, and in what order. Versioned like code." />
      <ErrorBox error={act.error ?? b.error} />

      <div className="mb-3 flex flex-wrap items-end gap-3">
        <Field id="branch" label="Branch">
          <select id="branch" className={inputCls} value={branch} onChange={(e) => setBranch(e.target.value)}>
            {branches.map((x: Any) => <option key={x.id} value={x.name}>{x.name}{x.isProtected ? " (protected)" : ""}</option>)}
          </select>
        </Field>
        {can("genome:edit") && <NewBranch genomeId={id} from={branch} onDone={async (name) => { await g.reload(); setBranch(name); }} />}
        <p className="mb-3 text-sm text-muted">Head <code>{b.data.commit.id.slice(0, 8)}</code> — “{b.data.commit.message}”</p>
      </div>
      {b.data.branch.isProtected && <p className="mb-3 rounded border border-line bg-panel px-3 py-2 text-sm">“main” is protected. To change it, create a branch, commit, and request a merge — a second designer approves.</p>}
      {pendingMerges.length > 0 && <p className="mb-3 text-sm"><Badge tone="warn">pending</Badge> {pendingMerges.length} merge request(s) awaiting approval.</p>}

      <div role="tablist" aria-label="Genome views" className="mb-3 flex gap-1 border-b border-line">
        {(["graph", "list", "changes", "history"] as const).map((t) => (
          <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={`-mb-px border-b-2 px-3 py-1.5 text-sm ${tab === t ? "border-brand font-semibold text-brand-dark" : "border-transparent text-muted"}`}>
            {{ graph: "Graph & gap heatmap", list: "Node list", changes: branch === "main" ? "Changes" : "Changes vs main", history: "History" }[t]}
          </button>
        ))}
      </div>

      {tab === "graph" && (
        <div className="grid gap-4 xl:grid-cols-[1fr_340px]">
          <div className="h-[560px] rounded-lg border border-line" aria-label="Genome graph. Use the Node list tab for a keyboard and screen-reader friendly view.">
            <ReactFlow nodes={nodes} edges={edges} fitView onNodeClick={(_, n) => setSelected(n.id)} onConnect={onConnect}
              nodesConnectable={!!editable} onNodeDragStop={(_, n) => setPositions({ ...positions, [n.id]: n.position })} proOptions={{ hideAttribution: false }}>
              <Background /><Controls />
            </ReactFlow>
          </div>
          <div className="space-y-3">
            <Card title="Legend">
              <ul className="space-y-1 text-sm">
                <li><span className="mr-2 inline-block h-3 w-3 rounded border-2 border-red-700 bg-red-50 align-middle" />No learning asset covers this node (gap)</li>
                <li><span className="mr-2 inline-block h-3 w-3 rounded border-2 border-amber-700 bg-amber-50 align-middle" />One asset</li>
                <li><span className="mr-2 inline-block h-3 w-3 rounded border-2 border-green-700 bg-green-50 align-middle" />Two or more assets</li>
                <li>Thick border / ★ = safety-critical · solid arrow = prerequisite · dashed = related</li>
              </ul>
              {editable && <p className="mt-2 text-xs text-muted">Drag from one node's edge handle to another to add a prerequisite.</p>}
            </Card>
            {node ? <NodeEditor node={node} editable={!!editable} onChange={setNode} draft={draft} setDraft={setDraft} onDelete={() => { setDraft({ ...draft, nodes: draft.nodes.filter((n: Any) => n.stable_id !== selected), edges: draft.edges.filter((e: Any) => e.from !== selected && e.to !== selected) }); setSelected(null); }} />
              : <Card title="Node"><p className="text-sm text-muted">Select a node to see its details.</p></Card>}
            {editable && <AddNode draft={draft} setDraft={setDraft} onAdded={setSelected} />}
          </div>
        </div>
      )}

      {tab === "list" && (
        <Card>
          <table className="w-full text-left text-sm">
            <caption className="sr-only">Genome nodes</caption>
            <thead className="text-muted"><tr><th className="py-1 pr-3 font-medium">Node</th><th className="pr-3 font-medium">Kind</th><th className="pr-3 font-medium">Bloom</th><th className="pr-3 font-medium">Difficulty</th><th className="pr-3 font-medium">Half-life</th><th className="pr-3 font-medium">Prerequisites</th><th className="font-medium">Coverage</th></tr></thead>
            <tbody>
              {draft.nodes.map((n: Any) => (
                <tr key={n.stable_id} className="border-t border-line align-top">
                  <td className="py-1.5 pr-3"><button className="text-left text-brand underline" onClick={() => { setSelected(n.stable_id); setTab("graph"); }}>{n.title}</button>{n.critical && <Badge tone="bad">critical</Badge>}<br /><code className="text-xs text-muted">{n.stable_id}</code></td>
                  <td className="pr-3">{n.kind.replace("_", " ")}</td><td className="pr-3">{n.bloom_level}</td><td className="pr-3">{n.difficulty}</td>
                  <td className="pr-3">{n.decay_half_life_days} d <span className="text-xs text-muted">({n.decay_source.replace("_", " ")})</span></td>
                  <td className="pr-3">{draft.edges.filter((e: Any) => e.to === n.stable_id && e.kind === "prerequisite").map((e: Any) => e.from).join(", ") || "—"}</td>
                  <td>{heat(coverage[n.stable_id] ?? 0).label}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      {tab === "changes" && <Changes genomeId={id} branch={branch} />}
      {tab === "history" && <History genomeId={id} />}

      {editable && (
        <Card title="Commit & merge" className="mt-4">
          <div className="flex flex-wrap items-end gap-2">
            <div className="min-w-64 flex-1"><Field id="msg" label="Commit message"><input id="msg" className={inputCls} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="What changed and why" /></Field></div>
            <div className="mb-3 flex gap-2">
              <Button onClick={commit} disabled={!dirty || message.length < 3 || act.busy}>Commit to {branch}</Button>
              <Button variant="secondary" onClick={() => setDraft(structuredClone(b.data.content))} disabled={!dirty}>Discard changes</Button>
            </div>
          </div>
          {dirty && <p className="text-sm text-warn">You have uncommitted changes.</p>}
          {!dirty && can("genome:request_merge") && <MergeRequest genomeId={id} branch={branch} onDone={() => g.reload()} />}
        </Card>
      )}
    </>
  );
}

function NodeEditor({ node, editable, onChange, draft, setDraft, onDelete }: { node: Any; editable: boolean; onChange: (p: Any) => void; draft: Any; setDraft: (d: Any) => void; onDelete: () => void }) {
  const prereqs = draft.edges.filter((e: Any) => e.to === node.stable_id || e.from === node.stable_id);
  return (
    <Card title={<>Node <code className="text-xs font-normal text-muted">{node.stable_id}</code></>}>
      <fieldset disabled={!editable} className="space-y-0">
        <Field id="n-title" label="Title"><input id="n-title" className={inputCls} value={node.title} onChange={(e) => onChange({ title: e.target.value })} /></Field>
        <Field id="n-desc" label="Description"><textarea id="n-desc" rows={3} className={inputCls} value={node.description} onChange={(e) => onChange({ description: e.target.value })} /></Field>
        <div className="grid grid-cols-2 gap-2">
          <Field id="n-kind" label="Kind"><select id="n-kind" className={inputCls} value={node.kind} onChange={(e) => onChange({ kind: e.target.value })}>{KINDS.map((k) => <option key={k}>{k}</option>)}</select></Field>
          <Field id="n-bloom" label="Bloom level"><select id="n-bloom" className={inputCls} value={node.bloom_level} onChange={(e) => onChange({ bloom_level: e.target.value })}>{BLOOM.map((k) => <option key={k}>{k}</option>)}</select></Field>
          <Field id="n-diff" label="Difficulty (0–1)"><input id="n-diff" type="number" min={0} max={1} step={0.05} className={inputCls} value={node.difficulty} onChange={(e) => onChange({ difficulty: Number(e.target.value) })} /></Field>
          <Field id="n-hl" label="Half-life (days)" hint={node.decay_source === "default_heuristic" ? "Default heuristic, not measured" : node.decay_source.replace("_", " ")}><input id="n-hl" type="number" min={1} className={inputCls} value={node.decay_half_life_days} onChange={(e) => onChange({ decay_half_life_days: Number(e.target.value), decay_source: "expert_estimate" })} /></Field>
        </div>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={node.critical} onChange={(e) => onChange({ critical: e.target.checked })} /> Safety- or compliance-critical</label>
      </fieldset>
      <h3 className="mt-3 text-sm font-semibold">Connections</h3>
      <ul className="mt-1 space-y-1 text-sm">
        {prereqs.length === 0 && <li className="text-muted">None</li>}
        {prereqs.map((e: Any) => (
          <li key={`${e.from}-${e.to}`} className="flex items-center justify-between gap-2">
            <span>{e.from === node.stable_id ? `→ ${e.to}` : `${e.from} →`} <span className="text-xs text-muted">({e.kind})</span></span>
            {editable && <Button variant="ghost" aria-label={`Remove connection ${e.from} to ${e.to}`} onClick={() => setDraft({ ...draft, edges: draft.edges.filter((x: Any) => x !== e) })}>Remove</Button>}
          </li>
        ))}
      </ul>
      {editable && <AddEdge node={node} draft={draft} setDraft={setDraft} />}
      {editable && <Button variant="danger" className="mt-3" onClick={onDelete}>Delete node</Button>}
    </Card>
  );
}

function AddEdge({ node, draft, setDraft }: { node: Any; draft: Any; setDraft: (d: Any) => void }) {
  const [from, setFrom] = useState("");
  const options = draft.nodes.filter((n: Any) => n.stable_id !== node.stable_id && !draft.edges.some((e: Any) => e.from === n.stable_id && e.to === node.stable_id));
  return (
    <form className="mt-2 flex items-end gap-2" onSubmit={(e) => { e.preventDefault(); if (from) { setDraft({ ...draft, edges: [...draft.edges, { from, to: node.stable_id, kind: "prerequisite" }] }); setFrom(""); } }}>
      <div className="flex-1"><Field id="add-pre" label="Add prerequisite"><select id="add-pre" className={inputCls} value={from} onChange={(e) => setFrom(e.target.value)}><option value="">Choose…</option>{options.map((n: Any) => <option key={n.stable_id} value={n.stable_id}>{n.title}</option>)}</select></Field></div>
      <Button type="submit" variant="secondary" className="mb-3" disabled={!from}>Add</Button>
    </form>
  );
}

function AddNode({ draft, setDraft, onAdded }: { draft: Any; setDraft: (d: Any) => void; onAdded: (id: string) => void }) {
  const [title, setTitle] = useState("");
  const [kind, setKind] = useState("procedure");
  const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60);
  const taken = draft.nodes.some((n: Any) => n.stable_id === slug);
  return (
    <Card title="Add node">
      <form onSubmit={(e) => {
        e.preventDefault();
        setDraft({ ...draft, nodes: [...draft.nodes, { stable_id: slug, kind, title, description: "", bloom_level: kind === "concept" ? "understand" : "apply", difficulty: 0.5, decay_half_life_days: 30, decay_source: "default_heuristic", critical: false, tags: [] }] });
        onAdded(slug); setTitle("");
      }}>
        <Field id="new-title" label="Title" hint={slug ? `id: ${slug}${taken ? " (already used)" : ""}` : undefined}><input id="new-title" className={inputCls} value={title} onChange={(e) => setTitle(e.target.value)} /></Field>
        <Field id="new-kind" label="Kind"><select id="new-kind" className={inputCls} value={kind} onChange={(e) => setKind(e.target.value)}>{KINDS.map((k) => <option key={k}>{k}</option>)}</select></Field>
        <Button type="submit" variant="secondary" disabled={title.length < 2 || !slug || taken}>Add node</Button>
      </form>
    </Card>
  );
}

function NewBranch({ genomeId, from, onDone }: { genomeId: string; from: string; onDone: (name: string) => Promise<void> }) {
  const [name, setName] = useState("");
  const act = useAction();
  return (
    <form className="flex items-end gap-2" onSubmit={(e) => { e.preventDefault(); void act.run(async () => { await api(`/genomes/${genomeId}/branches`, { body: { name, from } }); await onDone(name); setName(""); }); }}>
      <Field id="newbranch" label={`New branch from ${from}`}><input id="newbranch" className={inputCls} value={name} onChange={(e) => setName(e.target.value.toLowerCase())} placeholder="e.g. add-night-driving" /></Field>
      <Button type="submit" variant="secondary" className="mb-3" disabled={!name || act.busy}>Create branch</Button>
      {act.error && <span className="mb-3 text-sm text-bad" role="alert">{act.error}</span>}
    </form>
  );
}

function DiffView({ diff }: { diff: Any }) {
  if (diff.isEmpty) return <Empty>No differences.</Empty>;
  const v = (x: unknown) => (typeof x === "string" ? x : JSON.stringify(x));
  return (
    <div className="space-y-3 text-sm">
      {diff.nodesAdded.length > 0 && <div><h3 className="font-semibold text-ok">Added nodes</h3><ul className="list-disc pl-5">{diff.nodesAdded.map((n: Any) => <li key={n.stable_id}>{n.title} <code className="text-xs">{n.stable_id}</code></li>)}</ul></div>}
      {diff.nodesRemoved.length > 0 && <div><h3 className="font-semibold text-bad">Removed nodes</h3><ul className="list-disc pl-5">{diff.nodesRemoved.map((n: Any) => <li key={n.stable_id}>{n.title}</li>)}</ul></div>}
      {diff.nodesModified.length > 0 && <div><h3 className="font-semibold text-warn">Modified nodes</h3><ul className="list-disc pl-5">{diff.nodesModified.map((m: Any) => <li key={m.stable_id}><code>{m.stable_id}</code><ul className="pl-4">{m.changes.map((c: Any) => <li key={c.field}><strong>{c.field}</strong>: <del className="text-bad">{v(c.before)}</del> → <ins className="text-ok no-underline">{v(c.after)}</ins></li>)}</ul></li>)}</ul></div>}
      {(diff.edgesAdded.length > 0 || diff.edgesRemoved.length > 0) && <div><h3 className="font-semibold">Edges</h3><ul className="list-disc pl-5">{diff.edgesAdded.map((e: Any) => <li key={`+${e.from}${e.to}`} className="text-ok">+ {e.from} → {e.to} ({e.kind})</li>)}{diff.edgesRemoved.map((e: Any) => <li key={`-${e.from}${e.to}`} className="text-bad">− {e.from} → {e.to} ({e.kind})</li>)}</ul></div>}
    </div>
  );
}

function Changes({ genomeId, branch }: { genomeId: string; branch: string }) {
  const d = useApi(branch === "main" ? null : `/genomes/${genomeId}/diff?from=main&to=${encodeURIComponent(branch)}`);
  if (branch === "main") return <Card><p className="text-sm text-muted">Pick another branch to compare it with main.</p></Card>;
  return <Card title={`What ${branch} changes relative to main`}><ErrorBox error={d.error} />{d.data ? <DiffView diff={d.data} /> : <Loading />}</Card>;
}

function History({ genomeId }: { genomeId: string }) {
  const h = useApi<Any[]>(`/genomes/${genomeId}/commits`);
  return (
    <Card title="Commit log">
      <ErrorBox error={h.error} />
      {!h.data ? <Loading /> : (
        <ol className="space-y-2 text-sm">
          {h.data.map((c) => (
            <li key={c.id} className="border-l-2 border-line pl-3">
              <p><code className="text-xs">{c.id.slice(0, 8)}</code> <strong>{c.message}</strong> {c.parentIds.length > 1 && <Badge tone="info">merge</Badge>}</p>
              <p className="text-xs text-muted">{c.authorName ?? "system"} · {fmtDateTime(c.createdAt)} · snapshot <code>{c.snapshotHash.slice(0, 10)}</code>{c.parentIds.length > 0 && <> · parent{c.parentIds.length > 1 ? "s" : ""} {c.parentIds.map((p: string) => p.slice(0, 8)).join(", ")}</>}</p>
            </li>
          ))}
        </ol>
      )}
    </Card>
  );
}

function MergeRequest({ genomeId, branch, onDone }: { genomeId: string; branch: string; onDone: () => void }) {
  const preview = useApi(`/genomes/${genomeId}/merge-preview?source=${encodeURIComponent(branch)}&target=main`);
  const [note, setNote] = useState("");
  const [choices, setChoices] = useState<Record<number, "ours" | "theirs">>({});
  const [sent, setSent] = useState(false);
  const act = useAction();
  if (!preview.data) return preview.error ? <ErrorBox error={preview.error} /> : <Loading />;
  const p = preview.data;
  if (p.kind === "up_to_date") return <p className="text-sm text-muted">This branch has nothing new for main.</p>;
  if (sent) return <p className="text-sm text-ok" role="status">Merge request sent. Another designer must approve it in Approvals.</p>;

  if (p.kind === "conflicted") {
    const resolutions = p.conflicts.map((c: Any, i: number) => ({ type: c.type, stable_id: c.stable_id, field: c.field, choose: choices[i] ?? "ours" }));
    return (
      <div>
        <p className="text-sm font-semibold text-bad">Main has changed in ways that conflict with this branch. Choose which version to keep, then sync.</p>
        <ul className="mt-2 space-y-2 text-sm">
          {p.conflicts.map((c: Any, i: number) => (
            <li key={i} className="rounded border border-line p-2">
              <p>{c.type === "field" ? <><code>{c.stable_id}</code>.<strong>{c.field}</strong>: main has <em>{JSON.stringify(c.ours)}</em>, this branch has <em>{JSON.stringify(c.theirs)}</em></> : c.type === "delete_modify" ? <><code>{c.stable_id}</code> was deleted in {c.deletedIn === "ours" ? "main" : "this branch"} and edited in the other</> : c.type === "cycle" ? <>Merging would create a prerequisite cycle: {c.nodes.join(" → ")}</> : c.message ?? c.type}</p>
              <fieldset className="mt-1 flex gap-4"><legend className="sr-only">Resolution for conflict {i + 1}</legend>
                {(["ours", "theirs"] as const).map((k) => <label key={k} className="flex items-center gap-1"><input type="radio" name={`c${i}`} checked={(choices[i] ?? "ours") === k} onChange={() => setChoices({ ...choices, [i]: k })} />Keep {k === "ours" ? "main" : "this branch"}</label>)}
              </fieldset>
            </li>
          ))}
        </ul>
        <ErrorBox error={act.error} />
        <Button className="mt-2" disabled={act.busy} onClick={() => act.run(async () => { await api(`/genomes/${genomeId}/branches/${encodeURIComponent(branch)}/sync`, { body: { target: "main", resolutions } }); await preview.reload(); })}>Sync branch with resolutions</Button>
      </div>
    );
  }
  return (
    <div>
      <p className="text-sm">Merging into main would be a <strong>{p.kind.replace("_", "-")}</strong> merge.</p>
      <details className="my-2"><summary className="cursor-pointer text-sm text-brand">Show what changes</summary><div className="mt-2"><DiffView diff={p.diff} /></div></details>
      <div className="flex items-end gap-2">
        <div className="flex-1"><Field id="note" label="Note for the reviewer (optional)"><input id="note" className={inputCls} value={note} onChange={(e) => setNote(e.target.value)} /></Field></div>
        <Button className="mb-3" disabled={act.busy} onClick={() => act.run(async () => { await api(`/genomes/${genomeId}/merge-requests`, { body: { source: branch, note: note || undefined } }); setSent(true); onDone(); })}>Request merge into main</Button>
      </div>
      <ErrorBox error={act.error} />
    </div>
  );
}
