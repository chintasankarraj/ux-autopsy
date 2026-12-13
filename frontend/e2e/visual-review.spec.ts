import { test, expect } from "@playwright/test";
import path from "node:path";
import fs from "node:fs";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const outputDir = path.resolve(__dirname, "../../visual_qa/v1.7");
const rootOutputDir = path.resolve(__dirname, "../../visual_qa_v1.7");

test.beforeAll(async () => {
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }
  if (!fs.existsSync(rootOutputDir)) {
    fs.mkdirSync(rootOutputDir, { recursive: true });
  }
});

test("Visual QA & Audit - v1.7 Forensic Motion Layer", async ({ page }) => {
  test.setTimeout(180_000);

  const consoleErrors: string[] = [];
  page.on("console", msg => {
    if (msg.type() === "error") {
      consoleErrors.push(msg.text());
    }
  });
  page.on("pageerror", err => {
    throw err;
  });

  const capture = async (filename: string, rootFilename: string) => {
    const p1 = path.join(outputDir, filename);
    await page.screenshot({ path: p1, fullPage: false });
    const p2 = path.join(rootOutputDir, rootFilename);
    fs.copyFileSync(p1, p2);
  };

  const checkNoHorizontalOverflow = async (pageName: string) => {
    const overflow = await page.evaluate(() => {
      return document.documentElement.scrollWidth > document.documentElement.clientWidth;
    });
    expect(overflow, `Horizontal overflow detected on ${pageName}`).toBe(false);
  };

  // 1. Dashboard — 1440x900
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(350);
  await checkNoHorizontalOverflow("Dashboard 1440x900");
  await capture("1_dashboard_1440x900.png", "1_dashboard_1440x900.png");

  // 2. Dashboard — 390x844
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(350);
  await checkNoHorizontalOverflow("Dashboard 390x844");
  await capture("2_dashboard_390x844.png", "2_dashboard_390x844.png");

  // Reset to 1440x900 for desktop captures
  await page.setViewportSize({ width: 1440, height: 900 });

  // 3. Launch Demo and capture Pre-flight + Running Investigation Console
  await page.goto("/new?demo=1");
  await page.waitForLoadState("networkidle");
  await page.getByRole("button", { name: /start investigation/i }).click();

  // Capture Pre-flight Initialization screen
  await page.waitForTimeout(350);
  await capture("3b_preflight_initialization_1440x900.png", "3b_preflight_initialization_1440x900.png");

  // Transition to live console view
  const skipBtn = page.getByRole("button", { name: /skip to console/i });
  try {
    if (await skipBtn.isVisible()) {
      await skipBtn.click();
    }
  } catch {}
  await page.waitForSelector("text=Headless Chromium Automation Active", { timeout: 10_000 }).catch(() => {});
  await page.waitForTimeout(500);
  await checkNoHorizontalOverflow("Running Investigation 1440x900");
  await capture("3_running_investigation_1440x900.png", "3_running_investigation_1440x900.png");

  // 4. Session Results — 1440x900
  await page.waitForURL(/\/sessions\//, { timeout: 120_000 });
  await page.waitForLoadState("networkidle");
  await expect(page.getByText("UX health score")).toBeVisible();
  await expect(page.locator('[data-testid="animated-score"]')).toHaveAttribute("data-settled", "true", { timeout: 15_000 });
  await page.waitForTimeout(500); // allow forensic entrance settlement
  await checkNoHorizontalOverflow("Session Results 1440x900");
  await capture("4_session_results_1440x900.png", "4_session_results_1440x900.png");

  // 5. Timeline expanded — 1440x900
  const firstTimelineItem = page.locator(".timeline-track button").first();
  if (await firstTimelineItem.isVisible()) {
    await firstTimelineItem.click();
    await page.waitForTimeout(350);
  }
  await checkNoHorizontalOverflow("Timeline expanded 1440x900");
  await capture("5_timeline_expanded_1440x900.png", "5_timeline_expanded_1440x900.png");

  // 6. Compare — 1440x900
  await page.goto("/compare");
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(350);
  await checkNoHorizontalOverflow("Compare 1440x900");
  await capture("6_compare_1440x900.png", "6_compare_1440x900.png");

  // 7. Dashboard with prefers-reduced-motion enabled
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(350);
  await checkNoHorizontalOverflow("Dashboard with prefers-reduced-motion enabled");
  await capture("7_dashboard_reduced_motion.png", "7_dashboard_reduced_motion.png");

  // Confirm no unhandled console errors
  expect(consoleErrors).toEqual([]);
});
