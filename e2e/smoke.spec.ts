import { test, expect } from "@playwright/test";

test.describe("GoRide — fumée", () => {
  test("accueil affiche le hero et la navigation", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveTitle(/GoRide/i);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByRole("link", { name: /réserver|véhicules/i }).first()).toBeVisible();
  });

  test("catalogue véhicules accessible", async ({ page }) => {
    await page.goto("/vehicules");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(/catalogue/i);
  });

  test("pages légales et connexion", async ({ page }) => {
    await page.goto("/legal");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

    await page.goto("/sign-in");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  });

  test("réservation sans véhicule redirige vers la recherche", async ({ page }) => {
    await page.goto("/reserver");
    await expect(page).toHaveURL(/\/recherche/);
  });

  test("API santé répond", async ({ request }) => {
    const res = await request.get("/api/health");
    expect(res.ok()).toBeTruthy();
    const body = (await res.json()) as { status?: string };
    expect(body.status).toBe("ok");
  });
});
