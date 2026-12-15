import { expect, test } from "@playwright/test";

test.describe("StreakPilot Core Workflows", () => {
  test("PWA assets, health endpoint, and auth guard redirect", async ({ page, request }) => {
    const manifestRes = await request.get("/manifest.webmanifest");
    expect(manifestRes.status()).toBe(200);
    const manifest = await manifestRes.json();
    expect(manifest.name).toContain("StreakPilot");
    expect(manifest.display).toBe("standalone");
    expect(Array.isArray(manifest.icons)).toBe(true);

    const swRes = await request.get("/sw.js");
    expect(swRes.status()).toBe(200);
    const swText = await swRes.text();
    expect(swText).toContain("notificationclick");

    const healthRes = await request.get("/api/health");
    expect(healthRes.status()).toBe(200);
    const health = await healthRes.json();
    expect(health.ok).toBe(true);

    // Unauthenticated access to protected route redirects to /auth
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/auth/);
  });

  test("full desktop demo flow across all pages", async ({ page }) => {
    await page.goto("/");
    await expect(
      page.getByText("Never lose an achievement to a forgotten task.")
    ).toBeVisible();

    // Enter Demo Mode
    await page.getByRole("button", { name: "Try Interactive Demo" }).click();
    await expect(page).toHaveURL(/\/dashboard/);
    await expect(
      page.getByRole("heading", { name: "Welcome back, Alex Rivera" })
    ).toBeVisible();
    await expect(page.getByText("27d")).toBeVisible();

    // Complete daily login task
    await page
      .getByRole("button", { name: /Mark Daily Builder Center Login complete/i })
      .click();
    await expect(page.getByText(/Recorded completion/i)).toBeVisible();

    // Challenges: verify template, create custom challenge, pause/resume
    await page.getByRole("link", { name: "Challenges" }).click();
    await expect(page).toHaveURL(/\/challenges/);
    await expect(page.getByText("AWS Builder Center Student Rewards").first()).toBeVisible();

    await page.getByRole("button", { name: /Create Custom Challenge/i }).click();
    await page.getByPlaceholder(/30-Day LeetCode Streak/i).fill("E2E Test Sprint");
    await page.getByRole("button", { name: "Create Challenge" }).click();
    await expect(page.getByText("E2E Test Sprint")).toBeVisible();

    // Achievements
    await page.getByRole("link", { name: "Achievements" }).click();
    await expect(page).toHaveURL(/\/achievements/);
    await expect(
      page.getByRole("heading", { name: /Achievement & Badge Tracker/i })
    ).toBeVisible();

    // Calendar
    await page.getByRole("link", { name: "Calendar" }).click();
    await expect(page).toHaveURL(/\/calendar/);
    await page.getByRole("button", { name: "Next week" }).click();
    await page.getByRole("button", { name: "Today" }).click();

    // Streaks
    await page.getByRole("link", { name: "Streaks" }).click();
    await expect(page).toHaveURL(/\/streaks/);
    await expect(page.getByText(/12-Week Activity Heatmap/i)).toBeVisible();

    // Notifications
    await page.getByRole("link", { name: "Notifications" }).click();
    await expect(page).toHaveURL(/\/notifications/);
    await page.getByRole("button", { name: /Send Test Notification/i }).click();
    await expect(page.getByText(/Preview:|Displayed local browser/i)).toBeVisible();

    // Settings & Theme toggle
    await page.getByRole("link", { name: "Settings" }).click();
    await expect(page).toHaveURL(/\/settings/);
    await page.getByRole("button", { name: /Switch to Light/i }).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  });

  test("mobile responsive layout works without horizontal overflow", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/");
    await page.getByRole("button", { name: "Try Interactive Demo" }).click();
    await expect(page).toHaveURL(/\/dashboard/);

    const hasOverflow = await page.evaluate(() => {
      return document.documentElement.scrollWidth > window.innerWidth + 2;
    });
    expect(hasOverflow).toBe(false);

    // Open mobile drawer menu
    await page.getByRole("button", { name: "Toggle menu" }).click();
    await expect(page.getByRole("link", { name: "Challenges" })).toBeVisible();
  });
});
