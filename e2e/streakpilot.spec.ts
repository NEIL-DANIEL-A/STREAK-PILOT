import { expect, test } from "@playwright/test";

test.describe("StreakPilot Core Workflows", () => {
  test("landing page, demo mode, task completion, and PWA assets", async ({ page, request }) => {
    // 1. Verify PWA manifest & service worker are served
    const manifestRes = await request.get("/manifest.webmanifest");
    expect(manifestRes.status()).toBe(200);
    const swRes = await request.get("/sw.js");
    expect(swRes.status()).toBe(200);

    // 2. Landing page
    await page.goto("/");
    await expect(
      page.getByText("Never lose an achievement to a forgotten task.")
    ).toBeVisible();

    // 3. Enter Demo Mode
    await page.getByRole("button", { name: "Try Interactive Demo" }).click();
    await expect(page).toHaveURL(/\/dashboard/);
    await expect(page.getByText("Welcome back, Alex Rivera")).toBeVisible();
    await expect(page.getByText("27d")).toBeVisible();

    // 4. Complete an activity
    await page.getByRole("button", { name: /Mark Daily Builder Center Login complete/i }).click();
    await expect(page.getByText(/Recorded completion/i)).toBeVisible();

    // 5. Navigate to Challenges, Streaks, and Notifications
    await page.getByRole("link", { name: "Challenges" }).click();
    await expect(page).toHaveURL(/\/challenges/);
    await expect(page.getByText("AWS Builder Center Student Rewards").first()).toBeVisible();

    await page.getByRole("link", { name: "Streaks" }).click();
    await expect(page).toHaveURL(/\/streaks/);
    await expect(page.getByText(/12-Week Activity Heatmap/i)).toBeVisible();
  });
});
