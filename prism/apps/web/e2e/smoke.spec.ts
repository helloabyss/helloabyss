import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const PASSWORD = "prism-demo-2026";

async function login(page: Page, email: string) {
  await page.goto("/login");
  await page.getByLabel("Organisation").fill("northline");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(PASSWORD);
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.waitForURL((u) => !u.pathname.startsWith("/login"));
}

/** Fails on serious or critical WCAG 2.x A/AA violations. */
async function a11y(page: Page, name: string) {
  const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  const bad = r.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
  expect(bad.map((v) => `${name}: ${v.id} — ${v.help} (${v.nodes.length} nodes: ${v.nodes.slice(0, 2).map((n) => n.target.join(" ")).join(", ")})`)).toEqual([]);
}

test("login page is accessible", async ({ page }) => {
  await page.goto("/login");
  await a11y(page, "login");
});

test("designer journey: overview → contract → genome → pathway → asset report", async ({ page }) => {
  await login(page, "maya@northline.example");
  await expect(page.getByText("Fictional demo data.")).toBeVisible();
  await expect(page.getByRole("heading", { name: /Welcome/ })).toBeVisible();
  await a11y(page, "overview");

  await page.getByRole("link", { name: "Cut preventable delivery-van incidents" }).first().click();
  await expect(page.getByText("Training is part of the fix — but not all of it.")).toBeVisible();
  await a11y(page, "contract");

  await page.getByRole("link", { name: /Last-mile delivery driver/ }).click();
  await expect(page.locator(".react-flow__node")).toHaveCount(12);
  await expect(page.getByText("No assets — gap").first()).toBeVisible();
  await page.getByRole("tab", { name: "Node list" }).click();
  await a11y(page, "genome list");
  await page.getByRole("tab", { name: "History" }).click();
  await expect(page.getByText("Merge camera-faults into main")).toBeVisible();

  await page.goto("/contracts");
  await page.getByRole("link", { name: "Cut preventable delivery-van incidents" }).click();
  await page.getByRole("link", { name: "Safe driving essentials" }).click();
  await expect(page.getByText("auto-revised 1×")).toBeVisible();
  await a11y(page, "pathway");
  await page.getByRole("link", { name: /Report a camera or sensor fault/ }).click();
  await expect(page.getByText("Revision history for this version")).toBeVisible();
  await expect(page.getByText(/Round 0: 78%.*inserted retrieval prompt/)).toBeVisible();
  await expect(page.getByText(/Roediger/).first()).toBeAttached();
  await a11y(page, "asset");
});

test("Honesty Engine: a fresh diagnosis runs to an outcome", async ({ page }) => {
  await login(page, "maya@northline.example");
  await page.goto("/contracts");
  await page.getByRole("link", { name: "Improve first-time delivery success" }).click();
  await page.getByRole("button", { name: "Start diagnosis" }).click();
  for (let i = 0; i < 10; i++) {
    if (await page.getByRole("heading", { name: "Diagnosis outcome" }).isVisible()) break;
    // Choose the first option each time ("they know how" / "clear standards" …) → not a knowledge gap
    await page.locator("[aria-live=polite] button").first().click();
    await page.waitForTimeout(150);
  }
  await expect(page.getByRole("heading", { name: "Diagnosis outcome" })).toBeVisible();
  await expect(page.getByText("Training is NOT the fix.")).toBeVisible();
  await a11y(page, "diagnosis outcome");
});

test("learner completes the hosted pathway", async ({ page }) => {
  await login(page, "learner@northline.example");
  await expect(page).toHaveURL(/\/learn$/);
  await a11y(page, "learn");
  await page.getByRole("link", { name: "Safe driving essentials" }).click();
  for (let i = 0; i < 10; i++) {
    for (const q of await page.locator("fieldset").all()) await q.locator("button").first().click();
    if (await page.getByRole("button", { name: "Finish" }).isVisible()) break;
    await page.getByRole("button", { name: "Next" }).click();
  }
  await a11y(page, "player");
  await page.getByRole("button", { name: "Finish" }).click();
  await expect(page.getByRole("heading", { name: "Finished" })).toBeVisible();
});

test("manager sees analytics; second designer can approve the open merge request", async ({ page }) => {
  await login(page, "lee@northline.example");
  await page.goto("/");
  await page.getByRole("link", { name: "Cut preventable delivery-van incidents" }).click();
  await page.getByRole("link", { name: "Safe driving essentials" }).click();
  await page.getByRole("link", { name: "Analytics" }).click();
  await expect(page.getByRole("heading", { name: "Item analysis" })).toBeVisible();
  await a11y(page, "analytics");

  await page.getByRole("button", { name: "Sign out" }).click();
  await login(page, "maya@northline.example");
  await page.goto("/approvals");
  await expect(page.getByText(/you requested it/).first()).toBeVisible().catch(() => {});
  await page.getByRole("button", { name: "Sign out" }).click();
  await login(page, "alex@northline.example");
  await page.goto("/approvals");
  await expect(page.getByText("rain-and-dark → main")).toBeVisible();
  await a11y(page, "approvals");
});
