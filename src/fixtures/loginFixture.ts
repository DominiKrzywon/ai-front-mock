import { test as base } from "@fixtures/harFixture";
import { authStatePath } from "@helpers/auth";
import { CartPage } from "@pages/cartPage";
import { CheckoutPage } from "@pages/checkoutPage";
import { DashboardPage } from "@pages/dashboardPage";
import { LoginPage } from "@pages/loginPage";
import { PaymentPage } from "@pages/paymentPage";
import { ProductDetailsPage } from "@pages/productDetailsPage";
import { ProductsPage } from "@pages/productsPage";
import { UserRole } from "../enums/userRole";

type Pages = {
  cartPage: CartPage;
  checkoutPage: CheckoutPage;
  loginPage: LoginPage;
  dashboardPage: DashboardPage;
  paymentPage: PaymentPage;
  productDetailsPage: ProductDetailsPage;
  productsPage: ProductsPage;
};

export const test = base.extend<Pages & { role: UserRole }>({
  cartPage: async ({ page }, use) => {
    await use(new CartPage(page));
  },
  checkoutPage: async ({ page }, use) => {
    await use(new CheckoutPage(page));
  },
  loginPage: async ({ page }, use) => {
    await use(new LoginPage(page));
  },
  dashboardPage: async ({ page }, use) => {
    await use(new DashboardPage(page));
  },
  paymentPage: async ({ page }, use) => {
    await use(new PaymentPage(page));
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
