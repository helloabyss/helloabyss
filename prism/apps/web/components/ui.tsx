"use client";
import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";

export function Button({ variant = "primary", className = "", ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "secondary" | "danger" | "ghost" }) {
  const v = {
    primary: "bg-brand text-white hover:bg-brand-dark border-brand",
    secondary: "bg-white text-ink border-line hover:bg-panel",
    danger: "bg-white text-bad border-bad hover:bg-red-50",
    ghost: "bg-transparent text-brand border-transparent hover:underline px-1",
  }[variant];
  return <button {...p} className={`inline-flex items-center gap-2 rounded-md border px-3 py-1.5 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-50 ${v} ${className}`} />;
}

export function LinkButton({ href, children, variant = "secondary" }: { href: string; children: ReactNode; variant?: "primary" | "secondary" }) {
  const v = variant === "primary" ? "bg-brand text-white border-brand hover:bg-brand-dark" : "bg-white text-ink border-line hover:bg-panel";
  return <Link href={href} className={`inline-flex items-center gap-2 rounded-md border px-3 py-1.5 text-sm font-medium ${v}`}>{children}</Link>;
}

export function Card({ title, children, actions, className = "" }: { title?: ReactNode; children: ReactNode; actions?: ReactNode; className?: string }) {
  return (
    <section className={`rounded-lg border border-line bg-white ${className}`}>
      {(title || actions) && (
        <header className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-2.5">
          {title && <h2 className="text-base font-semibold">{title}</h2>}
          {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
        </header>
      )}
      <div className="p-4">{children}</div>
    </section>
  );
}

const TONES: Record<string, string> = {
  ok: "bg-green-50 text-ok border-green-300", warn: "bg-amber-50 text-warn border-amber-300", bad: "bg-red-50 text-bad border-red-300",
  info: "bg-indigo-50 text-brand-dark border-indigo-200", neutral: "bg-panel text-muted border-line",
};
export function Badge({ tone = "neutral", children }: { tone?: keyof typeof TONES | string; children: ReactNode }) {
  return <span className={`inline-block rounded border px-1.5 py-0.5 text-xs font-medium ${TONES[tone] ?? TONES.neutral}`}>{children}</span>;
}

export function statusTone(s: string) {
  if (/signed|approved|published|complete|passed|ready|draft$/.test(s) && !/needs/.test(s)) return s === "draft" ? "neutral" : "ok";
  if (/pending|diagnosing|proposed|in_review|generating|in_progress/.test(s)) return "warn";
  if (/rejected|failed|not_training|needs_review/.test(s)) return "bad";
  return "neutral";
}

export function PageHeader({ title, subtitle, actions, crumbs }: { title: ReactNode; subtitle?: ReactNode; actions?: ReactNode; crumbs?: { href: string; label: string }[] }) {
  return (
    <div className="mb-5">
      {crumbs && (
        <nav aria-label="Breadcrumb" className="mb-1 text-sm text-muted">
          {crumbs.map((c, i) => <span key={c.href}>{i > 0 && " / "}<Link className="hover:underline" href={c.href}>{c.label}</Link></span>)}
        </nav>
      )}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">{title}</h1>
          {subtitle && <p className="mt-1 text-muted">{subtitle}</p>}
        </div>
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </div>
    </div>
  );
}

export function ErrorBox({ error }: { error: string | null | undefined }) {
  if (!error) return null;
  return <p role="alert" className="my-2 rounded border border-red-300 bg-red-50 px-3 py-2 text-sm text-bad">{error}</p>;
}

export function Loading({ label = "Loading…" }: { label?: string }) {
  return <p role="status" className="text-muted">{label}</p>;
}

export function Field({ label, hint, children, id }: { label: string; hint?: string; children: ReactNode; id: string }) {
  return (
    <div className="mb-3">
      <label htmlFor={id} className="mb-1 block text-sm font-medium">{label}</label>
      {children}
      {hint && <p id={`${id}-hint`} className="mt-1 text-xs text-muted">{hint}</p>}
    </div>
  );
}

export const inputCls = "w-full rounded-md border border-line px-2.5 py-1.5 text-sm";

export function Meter({ value, label }: { value: number; label: string }) {
  const pct = Math.round(value * 100);
  const tone = value >= 0.85 ? "bg-ok" : value >= 0.6 ? "bg-warn" : "bg-bad";
  return (
    <div className="flex items-center gap-2" role="meter" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={label}>
      <div className="h-2 w-28 rounded bg-gray-200"><div className={`h-2 rounded ${tone}`} style={{ width: `${pct}%` }} /></div>
      <span className="text-sm tabular-nums">{pct}%</span>
    </div>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="rounded border border-dashed border-line p-4 text-center text-sm text-muted">{children}</p>;
}

export const fmtDate = (d: string | Date) => new Date(d).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
export const fmtDateTime = (d: string | Date) => new Date(d).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
