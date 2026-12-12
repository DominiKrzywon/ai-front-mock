import { test as base } from "@fixtures/harFixture";
import { seedAuthSession, signInViaApi } from "@helpers/auth";
import { demoClientUser } from "@helpers/users";
import { DashboardPage } from "@pages/dashboardPage";
import { LoginPage } from "@pages/loginPage";
import { ProductDetailsPage } from "@pages/productDetailsPage";
import { ProductsPage } from "@pages/productsPage";
import type { AuthSession } from "@typings/authSession";

type Pages = {
  loginPage: LoginPage;
  dashboardPage: DashboardPage;
  productDetailsPage: ProductDetailsPage;
  productsPage: ProductsPage;
};

type LoginFixtures = {
  loginViaApi: AuthSession | null;
  skipAutoLogin: boolean;
};

export const test = base.extend<Pages & LoginFixtures>({
  loginPage: async ({ page }, use) => {
    await use(new LoginPage(page));
  },
  dashboardPage: async ({ page }, use) => {
    await use(new DashboardPage(page));
  },
  productDetailsPage: async ({ page }, use) => {
    await use(new ProductDetailsPage(page));
  },
  productsPage: async ({ page }, use) => {
    await use(new ProductsPage(page));
  },
  skipAutoLogin: [false, { option: true }],
  loginViaApi: [
    async ({ baseURL, context, skipAutoLogin }, use) => {
      if (skipAutoLogin) return use(null);
      if (!baseURL) throw new Error("Set BASE_URL to initialize the browser session for API login.");

      const session = await signInViaApi(context.request, demoClientUser);
      await seedAuthSession(context, baseURL, session);
      await use(session);
    },
    { auto: true },
  ],
});
