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
    await expect(page.getByRole("heading", { name: /all 21 Builder Center badges/ })).toBeVisible();

    await page.getByRole("button", { name: "Try the demo" }).click();
    await expect(page).toHaveURL(/\/dashboard/);
    await page.getByRole("button", { name: "Mark Visit Builder Center complete" }).click();
    await expect(page.getByText(/Recorded completion/)).toBeVisible();

    const nav = page.getByRole("navigation", { name: "Main", exact: true });
    await nav.getByRole("link", { name: "Badges" }).click();
    await expect(page.getByRole("region", { name: "Visit streak" })).toBeVisible();

    await nav.getByRole("link", { name: "Reminders" }).click();
    await page.getByRole("button", { name: "Send test" }).click();
    await expect(page.getByText(/Preview:/)).toBeVisible();

    await nav.getByRole("link", { name: "Settings" }).click();
    await page.getByRole("button", { name: /Switch to Light/i }).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  });

  test("mobile responsive layout works without horizontal overflow", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/");
    await page.getByRole("button", { name: "Try the demo" }).click();
    await expect(page).toHaveURL(/\/dashboard/);

    const hasOverflow = await page.evaluate(() => {
      return document.documentElement.scrollWidth > window.innerWidth + 2;
    });
    expect(hasOverflow).toBe(false);

    await expect(
      page.getByRole("navigation", { name: "Main mobile" }).getByRole("link", { name: "Badges" })
    ).toBeVisible();
  });
});
