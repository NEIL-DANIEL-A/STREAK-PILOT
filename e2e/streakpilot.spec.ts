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

  test("home page leads to sign-up, and there is no demo", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { name: /all 21 Builder Center badges/ })).toBeVisible();
    await expect(page.getByText(/demo/i)).toHaveCount(0);

    await page.getByRole("link", { name: "Start tracking" }).click();
    await expect(page.getByRole("heading", { name: "Create your account" })).toBeVisible();
  });

  test("mobile responsive layout works without horizontal overflow", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    for (const path of ["/", "/auth?mode=signup"]) {
      await page.goto(path);
      const hasOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 2
      );
      expect(hasOverflow).toBe(false);
    }
  });
});
