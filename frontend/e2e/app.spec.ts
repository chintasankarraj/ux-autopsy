import { test, expect } from "@playwright/test";

test.beforeEach(async ({ page }) => { page.on("pageerror", error => { throw error; }); });
test("dashboard and launch form load", async ({ page }) => {
  await page.goto("/"); await expect(page.getByRole("heading", { level: 1 })).toContainText("Know where users struggle");
  await page.getByRole("link", { name: /new investigation/i }).first().click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Test a real user path");
  await expect(page.getByLabel("Website URL")).toBeVisible();
  await expect(page.getByLabel("What should the agent accomplish?")).toBeVisible();
});
test("demo investigation exposes evidence-led results", async ({ page }) => {
  test.setTimeout(180_000); await page.goto("/new?demo=1"); await page.getByRole("button", { name: /start investigation/i }).click();
  await page.waitForURL(/\/sessions\//, { timeout: 150_000 });
  await expect(page.getByText("UX health score")).toBeVisible();
  const animatedScore = page.locator('[data-testid="animated-score"]');
  await expect(animatedScore).toHaveAttribute("data-settled", "true", { timeout: 15_000 });
  const displayedScore = await animatedScore.innerText();
  const breakdownScore = await page.locator('[data-testid="breakdown-overall-score"]').innerText();
  expect(displayedScore).toBe(breakdownScore);
  await expect(page.getByText("Investigation timeline")).toBeVisible();
  await expect(page.getByText(/Recorded findings/)).toBeVisible();
});
test("compare page loads", async ({ page }) => { await page.goto("/compare"); await expect(page.getByRole("heading", { level: 1 })).toContainText("Compare recorded experiences"); });
