import { test } from "@fixtures/loginFixture";
import { demoClientUser } from "@helpers/users";
import { expect } from "@playwright/test";

test.use({ storageState: { cookies: [], origins: [] }, recordNetwork: false, trace: "off" });

test.describe("Client sign-in", { tag: "@login" }, () => {
  test("valid client credentials open the client dashboard", async ({ page, loginPage, dashboardPage }) => {
    await loginPage.goto();
    await loginPage.login(demoClientUser.username, demoClientUser.password);

    await expect(page).toHaveURL("/");
    await expect(dashboardPage.welcomeHeading).toBeVisible();
    await expect(dashboardPage.adminLink).toBeHidden();
  });

  test("the dashboard redirects an unauthenticated visitor to the login form", async ({ dashboardPage, loginPage }) => {
    await dashboardPage.goto();

    await expect(loginPage.signInButton).toBeVisible();
  });
});
