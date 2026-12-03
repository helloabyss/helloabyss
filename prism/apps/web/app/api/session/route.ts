import { NextResponse } from "next/server";
import { API_URL, COOKIE } from "@/lib/server";

export async function POST(req: Request) {
  const body = await req.text();
  const r = await fetch(`${API_URL}/auth/login`, { method: "POST", headers: { "Content-Type": "application/json" }, body });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) return NextResponse.json({ message: data.message ?? "Sign-in failed" }, { status: r.status });
  const res = NextResponse.json({ user: data.user, tenant: data.tenant });
  res.cookies.set(COOKIE, data.token, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 8 });
  return res;
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.delete(COOKIE);
  return res;
}
