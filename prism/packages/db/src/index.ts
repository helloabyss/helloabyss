import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { eq, sql } from "drizzle-orm";
import pg from "pg";
import * as schema from "./schema";

export * as schema from "./schema";
export type Db = NodePgDatabase<typeof schema>;
export type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];

export function createDb(url: string, max = 10) {
  const pool = new pg.Pool({ connectionString: url, max });
  const db = drizzle(pool, { schema });
  return { pool, db };
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Runs `fn` in a transaction scoped to one tenant. `set_config(..., true)` is
 * transaction-local, so the setting cannot leak to the next pooled request.
 * RLS policies read it via prism_current_tenant().
 */
export async function withTenant<T>(db: Db, tenantId: string, fn: (tx: Tx) => Promise<T>): Promise<T> {
  if (!UUID.test(tenantId)) throw new Error("invalid tenant id");
  return db.transaction(async (tx) => {
    await tx.execute(sql`select set_config('app.tenant_id', ${tenantId}, true)`);
    return fn(tx);
  });
}

export async function tenantBySlug(db: Db, slug: string) {
  const r = await db.execute<{ id: string; slug: string; name: string; settings: Record<string, unknown> }>(
    sql`select * from prism_tenant_by_slug(${slug})`,
  );
  return r.rows[0] ?? null;
}

/**
 * Owner-only: delete a tenant and everything it owns. The append-only
 * triggers on audit_log / ai_runs are suspended for this one transaction
 * (the app role cannot do this — it lacks the privilege). Used by the demo
 * seed, tests and GDPR tenant off-boarding.
 */
export async function dropTenant(ownerDb: Db, slug: string) {
  await ownerDb.transaction(async (tx) => {
    await tx.execute(sql`alter table audit_log disable trigger audit_log_append_only`);
    await tx.execute(sql`alter table ai_runs disable trigger ai_runs_append_only`);
    await tx.delete(schema.tenants).where(eq(schema.tenants.slug, slug));
    await tx.execute(sql`alter table audit_log enable trigger audit_log_append_only`);
    await tx.execute(sql`alter table ai_runs enable trigger ai_runs_append_only`);
  });
}
