import { apiEndpoints, apiRoute } from "@helpers/apiEndpoints";
import { mockGet } from "@helpers/apiRequests";
import type { Page } from "@playwright/test";
import type { Order } from "@typings/checkout";

export async function mockOrderReads(page: Page, id: number, getOrder: () => Order | undefined): Promise<void> {
  await page.route(apiRoute(apiEndpoints.order(id)), (route) => {
    if (route.request().method() !== "GET") return route.fallback();
    const order = getOrder();
    if (!order) return route.fulfill({ status: 404, json: { message: "Order not found" } });
    return route.fulfill({ json: order });
  });

  await mockGet(page, apiEndpoints.orderPayments(id), () => []);
}
