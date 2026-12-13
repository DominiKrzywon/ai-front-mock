import { test } from "@fixtures/loginFixture";
import { demoAdminUser } from "@helpers/users";
import { expect } from "@playwright/test";

test.use({ storageState: { cookies: [], origins: [] }, recordNetwork: false, trace: "off" });

const invalidUsername = "nonexistent-login-test-user";
const invalidPassword = "invalid-login-test-password";

test.describe("Admin sign-in", { tag: "@login" }, () => {
  test.beforeEach(async ({ loginPage }) => {
    await loginPage.goto();
  });

  test("valid admin credentials open the dashboard", async ({ page, loginPage, dashboardPage }) => {
    await loginPage.login(demoAdminUser.username, demoAdminUser.password);

    await expect(page).toHaveURL("/");
    await expect(dashboardPage.welcomeHeading).toBeVisible();
    await expect(dashboardPage.adminLink).toBeVisible();
  });

  test("invalid credentials show a sign-in error", async ({ page, loginPage }) => {
    await loginPage.login(invalidUsername, invalidPassword);

    await expect(loginPage.signInError).toHaveText("Invalid username/password");
    await expect(page).toHaveURL("/login");
  });

  test("a missing username prevents sign-in", async ({ page, loginPage }) => {
    await loginPage.passwordInput.fill(invalidPassword);
    await loginPage.submit();

    await expect(loginPage.usernameError).toHaveText("Username is required");
    await expect(page).toHaveURL("/login");
  });

  test("a missing password prevents sign-in", async ({ page, loginPage }) => {
    await loginPage.usernameInput.fill(invalidUsername);
    await loginPage.submit();

    await expect(loginPage.passwordError).toHaveText("Password is required");
    await expect(page).toHaveURL("/login");
  });
});
