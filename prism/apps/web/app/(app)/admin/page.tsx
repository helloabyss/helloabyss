"use client";
import { useEffect, useState } from "react";
import { StubBanner } from "@/components/shell";
import { useCan } from "@/components/session";
import { Badge, Button, Card, ErrorBox, Field, fmtDateTime, inputCls, Loading, PageHeader } from "@/components/ui";
import { api, useAction, useApi, type Any } from "@/lib/api";

const ROLES = ["tenant_admin", "designer", "sme", "manager", "learner", "executive"];

function Users() {
  const { data, error, reload } = useApi<Any[]>("/admin/users");
  const act = useAction();
  const can = useCan();
  const [f, setF] = useState({ name: "", email: "", password: "", role: "designer" });
  const [q, setQ] = useState("");
  const create = (e: React.FormEvent) => { e.preventDefault(); void act.run(async () => { await api("/admin/users", { body: { name: f.name, email: f.email, password: f.password || undefined, roles: [f.role] } }); setF({ name: "", email: "", password: "", role: "designer" }); await reload(); }); };
  const erase = (u: Any) => { if (confirm(`Erase personal data for ${u.name}? Learning records remain under an opaque id. This cannot be undone.`)) void act.run(async () => { await api(`/admin/users/${u.id}`, { method: "DELETE" }); await reload(); }); };
  const shown = (data ?? []).filter((u) => !q || `${u.name} ${u.email} ${u.roles.join(" ")}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <div className="space-y-4">
      <StubBanner feature="SCIM provisioning and SAML" phase={2}>Users are created here; OIDC sign-in works when configured.</StubBanner>
      <Card title="Add user">
        <form onSubmit={create} className="grid gap-x-4 md:grid-cols-5">
          <Field id="u-name" label="Name"><input id="u-name" className={inputCls} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} required /></Field>
          <Field id="u-email" label="Email"><input id="u-email" type="email" className={inputCls} value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} required /></Field>
          <Field id="u-pw" label="Password (≥10 chars, optional for SSO)"><input id="u-pw" type="password" className={inputCls} value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} /></Field>
          <Field id="u-role" label="Role"><select id="u-role" className={inputCls} value={f.role} onChange={(e) => setF({ ...f, role: e.target.value })}>{ROLES.map((r) => <option key={r}>{r}</option>)}</select></Field>
          <div className="flex items-end pb-3"><Button type="submit" disabled={act.busy}>Add</Button></div>
        </form>
        <ErrorBox error={act.error} />
      </Card>
      <Card title={`Users (${data?.length ?? "…"})`} actions={<><label htmlFor="uq" className="sr-only">Filter users</label><input id="uq" className={inputCls} placeholder="Filter" value={q} onChange={(e) => setQ(e.target.value)} /></>}>
        <ErrorBox error={error} />
        {!data ? <Loading /> : (
          <div className="max-h-[480px] overflow-auto">
            <table className="w-full text-left text-sm">
              <thead className="sticky top-0 bg-white text-muted"><tr><th className="py-1 font-medium">Name</th><th className="font-medium">Email</th><th className="font-medium">Roles</th><th className="font-medium">Status</th><th /></tr></thead>
              <tbody>{shown.map((u) => (
                <tr key={u.id} className="border-t border-line">
                  <td className="py-1.5">{u.name}</td><td>{u.email}</td><td>{u.roles.join(", ")}</td><td><Badge tone={u.status === "active" ? "ok" : "neutral"}>{u.status}</Badge></td>
                  <td>{can("gdpr:manage") && u.status === "active" && <Button variant="ghost" onClick={() => erase(u)} aria-label={`Erase ${u.name}`}>GDPR erase</Button>}</td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}

function Audit() {
  const { data, error } = useApi<Any[]>("/audit?limit=300");
  return (
    <Card title="Audit log (append-only)">
      <ErrorBox error={error} />
      {!data ? <Loading /> : (
        <div className="max-h-[600px] overflow-auto">
          <table className="w-full text-left text-sm">
            <thead className="sticky top-0 bg-white text-muted"><tr><th className="py-1 font-medium">When</th><th className="font-medium">Who</th><th className="font-medium">Action</th><th className="font-medium">Subject</th><th className="font-medium">Details</th></tr></thead>
            <tbody>{data.map((a) => (
              <tr key={a.id} className="border-t border-line align-top">
                <td className="whitespace-nowrap py-1.5 pr-2">{fmtDateTime(a.createdAt)}</td><td className="pr-2">{a.actorName ?? "system"}</td><td className="pr-2"><code>{a.action}</code></td>
                <td className="pr-2">{a.subjectType}</td><td className="max-w-md truncate text-xs text-muted" title={JSON.stringify(a.details)}>{JSON.stringify(a.details)}</td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      )}
    </Card>
  );
}

function AiRuns() {
  const { data, error } = useApi<Any[]>("/ai-runs");
  return (
    <Card title="AI calls">
      <p className="mb-2 text-sm text-muted">Every model call is logged with its prompt id and version, model, tokens, latency and outcome. Prompts and outputs are stored per run for audit.</p>
      <ErrorBox error={error} />
      {!data ? <Loading /> : (
        <div className="max-h-[600px] overflow-auto">
          <table className="w-full text-left text-sm">
            <thead className="sticky top-0 bg-white text-muted"><tr><th className="py-1 font-medium">When</th><th className="font-medium">Task</th><th className="font-medium">Prompt</th><th className="font-medium">Model</th><th className="font-medium">Tokens in/out</th><th className="font-medium">Latency</th><th className="font-medium">Status</th></tr></thead>
            <tbody>{data.map((r) => (
              <tr key={r.id} className="border-t border-line">
                <td className="whitespace-nowrap py-1.5 pr-2">{fmtDateTime(r.createdAt)}</td><td className="pr-2">{r.task}</td><td className="pr-2"><code>{r.promptId}@v{r.promptVersion}</code></td>
                <td className="pr-2">{r.model}</td><td className="pr-2 tabular-nums">{r.inputTokens ?? "—"} / {r.outputTokens ?? "—"}</td><td className="pr-2 tabular-nums">{r.latencyMs} ms</td>
                <td><Badge tone={r.status === "ok" ? "ok" : "bad"}>{r.status}</Badge>{r.error && <span className="ml-1 text-xs text-bad">{r.error}</span>}</td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      )}
    </Card>
  );
}

const STYLE_FIELDS: [string, string, number][] = [
  ["reading_grade_max", "Max reading grade (Flesch–Kincaid)", 0.5], ["segment_word_max", "Max words per text segment", 10], ["lesson_word_max", "Max words per lesson", 50],
  ["max_text_blocks_between_retrieval", "Max text blocks before a retrieval prompt", 1], ["feedback_min_words", "Min words of answer feedback", 1], ["pass_threshold", "Overall pass threshold (0–1)", 0.01],
];

function Settings() {
  const { data, error, reload } = useApi("/admin/settings");
  const [hs, setHs] = useState<Any>(null);
  const act = useAction();
  useEffect(() => { if (data) setHs(data.house_style); }, [data]);
  return (
    <div className="space-y-4">
      <Card title="House style (what the Pedagogy Engine scores against)">
        <ErrorBox error={error ?? act.error} />
        {!hs ? <Loading /> : (
          <form onSubmit={(e) => { e.preventDefault(); void act.run(async () => { await api("/admin/settings", { method: "PATCH", body: { house_style: hs } }); await reload(); }); }}>
            <div className="grid gap-x-4 md:grid-cols-3">
              {STYLE_FIELDS.map(([k, label, step]) => <Field key={k} id={k} label={label}><input id={k} type="number" step={step} className={inputCls} value={hs[k]} onChange={(e) => setHs({ ...hs, [k]: Number(e.target.value) })} /></Field>)}
            </div>
            <Button type="submit" disabled={act.busy}>Save house style</Button>
          </form>
        )}
      </Card>
      <Card title="Data portability">
        <p className="mb-2 text-sm">Download everything this tenant owns as JSON: contracts, genome history, assets, learner records, audit log and AI call log.</p>
        <a className="text-brand underline" href="/api/proxy/admin/export" download="prism-export.json">Export all data</a>
      </Card>
      <StubBanner feature="Benchmark Graph" phase={3}>Your tenant is opted out by default. No data leaves this tenant.</StubBanner>
    </div>
  );
}

export default function Admin() {
  const can = useCan();
  const tabs = [["users", "Users", "user:manage"], ["audit", "Audit log", "audit:view"], ["ai", "AI calls", "ai_runs:view"], ["settings", "Settings", "settings:manage"]].filter(([, , p]) => can(p!));
  const [tab, setTab] = useState(tabs[0]?.[0] ?? "audit");
  return (
    <>
      <PageHeader title="Administration" />
      <div role="tablist" aria-label="Admin sections" className="mb-4 flex gap-1 border-b border-line">
        {tabs.map(([k, label]) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k!)} className={`-mb-px border-b-2 px-3 py-1.5 text-sm ${tab === k ? "border-brand font-semibold text-brand-dark" : "border-transparent text-muted"}`}>{label}</button>)}
      </div>
      {tab === "users" && <Users />}{tab === "audit" && <Audit />}{tab === "ai" && <AiRuns />}{tab === "settings" && <Settings />}
    </>
  );
}
