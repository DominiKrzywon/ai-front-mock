import { expect, test } from "@playwright/test";

test("Playwright website has the expected title", async ({ page }) => {
  await page.goto("https://playwright.dev/");
  await expect(page).toHaveTitle(/Playwright/);
});
