import { test as base } from "@fixtures/loginFixture";
import { apiEndpoints, apiRoute } from "@helpers/apiEndpoints";
import { AdminInventoryPage } from "@pages/adminInventoryPage";
import { AdminOrdersPage } from "@pages/adminOrdersPage";
import { AdminOverviewPage } from "@pages/adminOverviewPage";
import { AdminProductsPage } from "@pages/adminProductsPage";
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
      const username = "mock-admin";
      const shellResponses: Record<string, unknown> = {
        [apiRoute(apiEndpoints.currentUser)]: {
          id: 1,
          username,
          email: "admin@example.test",
          roles: ["ROLE_ADMIN"],
          firstName: "Mock",
          lastName: "Admin",
        },
        [apiRoute(apiEndpoints.cart)]: { username, items: [], totalItems: 0, totalPrice: 0 },
        [apiRoute(apiEndpoints.currencies)]: [
          { code: "USD", name: "US Dollar", symbol: "$", rateToUsd: 1, updatedAt: "2026-01-02T03:04:05Z" },
        ],
      };
      const unexpectedRequests: string[] = [];

      await context.route("**/*", (route) => {
        const request = route.request();
        const method = request.method();
        const url = new URL(request.url());
        const shellResponse = shellResponses[url.href];
        if (method === "GET" && shellResponse) return route.fulfill({ json: shellResponse });
        if (method === "OPTIONS") return route.continue();
        if ((method === "GET" || method === "HEAD") && !url.pathname.startsWith("/api/")) {
          return route.continue();
        }

        unexpectedRequests.push(`${method} ${url.pathname}${url.search}`);
        return route.abort("blockedbyclient");
      });

      await use(undefined);

      expect(unexpectedRequests, "All admin API traffic and browser mutations must be mocked").toEqual([]);
    },
    { auto: true },
  ],
});
