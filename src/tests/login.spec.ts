import { test } from "@fixtures/loginFixture";
import { expect } from "@playwright/test";

test.use({ skipAutoLogin: true });

test("the dashboard redirects an unauthenticated visitor to the login form", async ({ dashboardPage, loginPage }) => {
  await dashboardPage.goto();

  await expect(loginPage.signInButton).toBeVisible();
});
