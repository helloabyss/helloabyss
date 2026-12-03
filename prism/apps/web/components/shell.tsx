"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { api } from "@/lib/api";
import { SessionProvider, type Session } from "./session";
import { Loading } from "./ui";

const NAV: { href: string; label: string; perm: string }[] = [
  { href: "/", label: "Overview", perm: "contract:view" },
  { href: "/contracts", label: "Outcome contracts", perm: "contract:view" },
  { href: "/approvals", label: "Approvals", perm: "approval:view" },
  { href: "/publications", label: "Publications", perm: "publication:view" },
  { href: "/learn", label: "My learning", perm: "player:use" },
  { href: "/admin", label: "Admin", perm: "audit:view" },
];

export function Shell({ children }: { children: ReactNode }) {
  const [s, setS] = useState<Session | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [stubsOpen, setStubsOpen] = useState(false);
  const path = usePathname();
  const router = useRouter();

  useEffect(() => {
    Promise.all([api("/auth/me"), api("/meta")]).then(([me, meta]) => setS({ me, meta })).catch((e) => setErr(e.message));
  }, []);

  if (err) return <main className="p-8"><p role="alert">Could not load your session: {err}. <Link className="text-brand underline" href="/login">Sign in again</Link></p></main>;
  if (!s) return <main className="p-8"><Loading /></main>;

  const can = (p: string) => s.me.permissions.includes(p);
  const logout = async () => { await fetch("/api/session", { method: "DELETE" }); router.push("/login"); };

  return (
    <SessionProvider value={s}>
      <a href="#main" className="skip-link">Skip to content</a>
      {s.me.tenant.demo && (
        <div className="bg-amber-100 px-4 py-1.5 text-center text-sm text-warn" role="note">
          <strong>Fictional demo data.</strong> Northline Freight, its people, incidents and learner results are invented to demonstrate PRISM.
        </div>
      )}
      {s.meta.ai.isDemo && (
        <div className="bg-indigo-50 px-4 py-1.5 text-center text-sm text-brand-dark" role="note">
          <strong>Offline demo AI.</strong> No model API key is set, so content comes from a deterministic template provider. Set <code>ANTHROPIC_API_KEY</code> to use Claude.
        </div>
      )}
      <div className="flex min-h-screen flex-col md:flex-row">
        <aside className="border-b border-line bg-panel md:w-60 md:border-b-0 md:border-r">
          <div className="px-4 py-4">
            <Link href="/" className="text-lg font-bold tracking-tight text-brand-dark">PRISM</Link>
            <p className="text-xs text-muted">{s.me.tenant.name}</p>
          </div>
          <nav aria-label="Main">
            <ul className="flex flex-wrap gap-1 px-2 pb-2 md:block">
              {NAV.filter((n) => can(n.perm)).map((n) => {
                const active = n.href === "/" ? path === "/" : path.startsWith(n.href);
                return (
                  <li key={n.href}>
                    <Link href={n.href} aria-current={active ? "page" : undefined} className={`block rounded px-3 py-1.5 text-sm ${active ? "bg-white font-semibold text-brand-dark shadow-sm" : "text-ink hover:bg-white"}`}>{n.label}</Link>
                  </li>
                );
              })}
            </ul>
          </nav>
          <div className="border-t border-line px-4 py-3 text-sm">
            <p className="font-medium">{s.me.user.name}</p>
            <p className="text-xs text-muted">{s.me.roles.join(", ").replace(/_/g, " ")}</p>
            <button onClick={logout} className="mt-2 text-sm text-brand underline">Sign out</button>
          </div>
          <div className="border-t border-line px-4 py-3">
            <button aria-expanded={stubsOpen} onClick={() => setStubsOpen(!stubsOpen)} className="text-xs font-medium text-muted underline">
              Not yet built ({s.meta.stubs.length})
            </button>
            {stubsOpen && (
              <ul className="mt-2 space-y-1 text-xs text-muted">
                {s.meta.stubs.map((x) => <li key={x.feature}><strong>{x.feature}</strong> — Phase {x.phase}{x.note && `. ${x.note}`}</li>)}
              </ul>
            )}
          </div>
        </aside>
        <main id="main" className="flex-1 px-4 py-6 md:px-8">{children}</main>
      </div>
    </SessionProvider>
  );
}

/** Inline banner for a screen region that is a visible placeholder. */
export function StubBanner({ feature, phase, children }: { feature: string; phase: number; children?: ReactNode }) {
  return (
    <div className="rounded border border-dashed border-amber-400 bg-amber-50 px-3 py-2 text-sm text-warn" role="note">
      <strong>STUB — {feature}</strong> (planned for Phase {phase}). {children}
    </div>
  );
}
