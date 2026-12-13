import { test as base } from "@fixtures/loginFixture";
import { guardRequests } from "@mock/requestGuard";
import { AdminInventoryPage } from "@pages/admin/inventoryPage";
import { AdminOrdersPage } from "@pages/admin/ordersPage";
import { AdminOverviewPage } from "@pages/admin/overviewPage";
import { AdminProductsPage } from "@pages/admin/productsPage";
import { expect } from "@playwright/test";
import { UserRole } from "../enums/userRole";

type Pages = {
  adminInventoryPage: AdminInventoryPage;
  adminOrdersPage: AdminOrdersPage;
  adminOverviewPage: AdminOverviewPage;
  adminProductsPage: AdminProductsPage;
};

export const test = base.extend<Pages & { adminApiGuard: undefined }>({
  role: UserRole.ADMIN,
  serviceWorkers: "block",
  adminInventoryPage: async ({ page }, use) => {
    await use(new AdminInventoryPage(page));
  },
  adminOrdersPage: async ({ page }, use) => {
    await use(new AdminOrdersPage(page));
  },
  adminOverviewPage: async ({ page }, use) => {
    await use(new AdminOverviewPage(page));
  },
  adminProductsPage: async ({ page }, use) => {
    await use(new AdminProductsPage(page));
  },
  adminApiGuard: [
    async ({ context }, use) => {
      const unexpectedRequests = await guardRequests(context, "admin");
      await use(undefined);

      expect(unexpectedRequests, "All admin API traffic and browser mutations must be mocked").toEqual([]);
    },
    { auto: true },
  ],
});
