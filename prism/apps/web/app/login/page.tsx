"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, ErrorBox, Field, inputCls } from "@/components/ui";

const DEMO_USERS = [
  ["maya@northline.example", "Instructional designer"],
  ["alex@northline.example", "Second designer (approves merges)"],
  ["sam@northline.example", "Subject-matter expert"],
  ["jordan@northline.example", "Executive (signs contracts)"],
  ["lee@northline.example", "Manager (analytics)"],
  ["learner@northline.example", "Learner"],
  ["admin@northline.example", "Tenant admin"],
];

export default function Login() {
  const router = useRouter();
  const [tenant, setTenant] = useState("northline");
  const [email, setEmail] = useState("maya@northline.example");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true); setError(null);
    const r = await fetch("/api/session", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ tenant, email, password }) });
    setBusy(false);
    if (!r.ok) { setError((await r.json()).message ?? "Sign-in failed"); return; }
    const { user } = await r.json();
    router.push(user.roles.length === 1 && user.roles[0] === "learner" ? "/learn" : "/");
  };

  return (
    <main id="main" className="mx-auto mt-16 max-w-md px-4">
      <h1 className="text-3xl font-bold text-brand-dark">PRISM</h1>
      <p className="mb-6 text-muted">The instructional design OS that starts from the business outcome.</p>
      <form onSubmit={submit} className="rounded-lg border border-line p-5" noValidate>
        <Field id="tenant" label="Organisation"><input id="tenant" className={inputCls} value={tenant} onChange={(e) => setTenant(e.target.value)} autoComplete="organization" required /></Field>
        <Field id="email" label="Email"><input id="email" type="email" className={inputCls} value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" required /></Field>
        <Field id="password" label="Password"><input id="password" type="password" className={inputCls} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required /></Field>
        <ErrorBox error={error} />
        <Button type="submit" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</Button>
        <p className="mt-3 text-xs text-muted">Single sign-on (OIDC) is available when configured by your administrator.</p>
      </form>
      <details className="mt-6 rounded border border-amber-300 bg-amber-50 p-3 text-sm">
        <summary className="cursor-pointer font-medium text-warn">Demo accounts (fictional Northline Freight)</summary>
        <p className="mt-2">Organisation <code>northline</code>, password <code>prism-demo-2026</code> for every account.</p>
        <ul className="mt-2 space-y-1">
          {DEMO_USERS.map(([e, r]) => (
            <li key={e}><button type="button" className="text-brand underline" onClick={() => { setEmail(e); setTenant("northline"); }}>{e}</button> — {r}</li>
          ))}
        </ul>
      </details>
    </main>
  );
}
