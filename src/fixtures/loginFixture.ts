import { test as base } from "@fixtures/harFixture";
import { DashboardPage } from "@pages/dashboardPage";
import { LoginPage } from "@pages/loginPage";
import { ProductsPage } from "@pages/productsPage";
import type { Page } from "@playwright/test";

type Pages = {
  loginPage: LoginPage;
  dashboardPage: DashboardPage;
  productsPage: ProductsPage;
  login: boolean;
};

export const test = base.extend<Pages & { authenticatedPage: Page }>({
  loginPage: async ({ page }, use) => {
    await use(new LoginPage(page));
  },
  dashboardPage: async ({ page }, use) => {
    await use(new DashboardPage(page));
  },
  productsPage: async ({ page }, use) => {
    await use(new ProductsPage(page));
  },
  login: [
    async ({ loginPage, dashboardPage }, use) => {
      await loginPage.goto();
      await loginPage.login();
      await dashboardPage.welcomeHeading.waitFor();
      await use(true);
    },
    { auto: true },
  ],
});
