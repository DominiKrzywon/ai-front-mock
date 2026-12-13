import { test as base } from "@fixtures/harFixture";
import { authStatePath } from "@helpers/auth";
import { CartPage } from "@pages/cartPage";
import { DashboardPage } from "@pages/dashboardPage";
import { LoginPage } from "@pages/loginPage";
import { ProductDetailsPage } from "@pages/productDetailsPage";
import { ProductsPage } from "@pages/productsPage";
import { UserRole } from "../enums/userRole";

type Pages = {
  cartPage: CartPage;
  loginPage: LoginPage;
  dashboardPage: DashboardPage;
  productDetailsPage: ProductDetailsPage;
  productsPage: ProductsPage;
};

export const test = base.extend<Pages & { role: UserRole }>({
  cartPage: async ({ page }, use) => {
    await use(new CartPage(page));
  },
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
  role: [UserRole.CLIENT, { option: true }],
  storageState: async ({ role }, use) => {
    await use(authStatePath(role));
  },
});
