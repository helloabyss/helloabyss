import { cookies } from "next/headers";
import { API_URL, COOKIE } from "@/lib/server";

/** Forwards browser calls to the API with the session's bearer token. */
async function forward(req: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const { path } = await params;
  const token = (await cookies()).get(COOKIE)?.value;
  const url = new URL(req.url);
  const target = `${API_URL}/${path.map(encodeURIComponent).join("/")}${url.search}`;
  const headers: Record<string, string> = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  const ct = req.headers.get("content-type");
  if (ct) headers["Content-Type"] = ct;
  const r = await fetch(target, { method: req.method, headers, body: ["GET", "HEAD"].includes(req.method) ? undefined : await req.text() });
  const out = new Headers();
  for (const h of ["content-type", "content-disposition"]) { const v = r.headers.get(h); if (v) out.set(h, v); }
  return new Response(r.body, { status: r.status, headers: out });
}
export { forward as GET, forward as POST, forward as PUT, forward as PATCH, forward as DELETE };
