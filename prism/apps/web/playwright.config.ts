import { defineConfig } from "@playwright/test";

/**
 * Smoke + accessibility tests. Expects the API (:4000) and web (:3000) to be
 * running against a freshly seeded demo database:
 *   pnpm db:seed && pnpm dev:api & pnpm --filter @prism/web build && pnpm --filter @prism/web start &
 */
export default defineConfig({
  testDir: "e2e",
  timeout: 60_000,
  workers: 1,
  use: { baseURL: process.env.WEB_URL ?? "http://localhost:3000", trace: "off" },
});
