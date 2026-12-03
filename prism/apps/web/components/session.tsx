"use client";
import { createContext, useContext, type ReactNode } from "react";
import type { Any } from "@/lib/api";

export interface Session {
  me: { user: { id: string; name: string; email: string }; tenant: { id: string; slug: string; name: string; demo: boolean; settings: Any }; roles: string[]; permissions: string[] };
  meta: { ai: { mode: string; isDemo: boolean; models: Record<string, string> }; pedagogyEngine: { version: string; rules: Any[] }; stubs: { feature: string; phase: number; note: string }[] };
}
const Ctx = createContext<Session | null>(null);
export const SessionProvider = ({ value, children }: { value: Session; children: ReactNode }) => <Ctx.Provider value={value}>{children}</Ctx.Provider>;
export function useSession() {
  const s = useContext(Ctx);
  if (!s) throw new Error("useSession outside provider");
  return s;
}
export function useCan() {
  const { me } = useSession();
  return (p: string) => me.permissions.includes(p);
}
