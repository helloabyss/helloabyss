import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import pg from "pg";

/** Applies migrations as the owner role. Pass a URL to target another database (tests). */
export async function runMigrations(url = process.env.DATABASE_OWNER_URL ?? "postgres://prism_owner:prism_owner@localhost:5432/prism") {
  const pool = new pg.Pool({ connectionString: url });
  try {
    await migrate(drizzle(pool), { migrationsFolder: new URL("../migrations", import.meta.url).pathname });
  } finally {
    await pool.end();
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const url = process.argv[2];
  runMigrations(url).then(() => console.log("migrations applied"), (e) => { console.error(e); process.exit(1); });
}
