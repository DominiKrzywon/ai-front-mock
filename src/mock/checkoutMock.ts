import { apiEndpoints, apiRoute } from "@helpers/apiEndpoints";
import { mockGet } from "@helpers/apiRequests";
import type { Page, Route } from "@playwright/test";
import type { Order, OrderError, OrderValidationErrors, ShippingAddress, TaxPreview } from "@typings/checkout";

export async function mockCheckoutDependencies(
  page: Page,
  preview: TaxPreview,
  beforeCurrentUser?: () => Promise<void>
): Promise<void> {
  await page.route(apiRoute(apiEndpoints.currentUser), async (route) => {
    if (route.request().method() !== "GET") return route.fallback();
    await beforeCurrentUser?.();
    return route.fulfill({
      json: {
        id: 1,
        username: "checkout-client",
        email: "checkout@example.test",
        roles: ["ROLE_CLIENT"],
        firstName: "Checkout",
        lastName: "Client",
      },
    });
  });

  await mockGet(page, apiEndpoints.currencies, () => [
    { code: "USD", name: "US Dollar", symbol: "$", rateToUsd: 1, updatedAt: "2026-01-02T03:04:05Z" },
  ]);

  const taxPreviewUrl = new URL(apiRoute(apiEndpoints.cartTaxPreview));
  await page.route(
    (url) => url.origin === taxPreviewUrl.origin && url.pathname === taxPreviewUrl.pathname,
    (route) => {
      const request = route.request();
      if (request.method() !== "GET") return route.fallback();
      if (new URL(request.url()).searchParams.get("country") !== "Poland") {
        return route.fulfill({ status: 404, json: { message: "Country not recognised" } });
      }
      return route.fulfill({ json: preview });
    }
  );
}

export async function mockOrderSuccess(
  page: Page,
  createOrder: (address: ShippingAddress) => Order | Promise<Order>
): Promise<void> {
  await mockOrderSubmission(page, async (route) => {
    const order = await createOrder(route.request().postDataJSON());
    await route.fulfill({ status: 201, json: order });
  });
}

export async function mockOrderError(
  page: Page,
  status: 400 | 409 | 503,
  json: OrderError | OrderValidationErrors
): Promise<void> {
  await mockOrderSubmission(page, (route) => route.fulfill({ status, json }));
}

export async function mockOrderNetworkError(page: Page): Promise<void> {
  await mockOrderSubmission(page, (route) => route.abort("failed"));
}

async function mockOrderSubmission(page: Page, handler: (route: Route) => Promise<void>): Promise<void> {
  await page.route(apiRoute(apiEndpoints.orders), (route) => {
    if (route.request().method() !== "POST") return route.fallback();
    return handler(route);
  });
}
