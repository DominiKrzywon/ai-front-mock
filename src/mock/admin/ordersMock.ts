import { apiEndpoints, apiRoute } from "@helpers/apiEndpoints";
import { mockOrderReads } from "@mock/orderReadsMock";
import type { Page } from "@playwright/test";
import type { Order } from "@typings/checkout";
import { firstPage } from "./pagination";

const pageSize = 10;

export async function mockOrders(page: Page, initialOrders: readonly Order[]): Promise<() => number> {
  const orders = initialOrders.map((order) => ({ ...order }));
  const listUrl = new URL(apiRoute(apiEndpoints.adminOrders));
  let statusUpdates = 0;

  await page.route(
    (url) => url.origin === listUrl.origin && url.pathname === listUrl.pathname,
    (route) => {
      if (route.request().method() !== "GET") return route.fallback();

      const query = new URL(route.request().url()).searchParams;
      if (query.get("page") !== "0" || query.get("size") !== String(pageSize)) return route.fallback();

      const status = query.get("status");
      const matchingOrders = orders.filter((order) => !status || order.status === status);
      return route.fulfill({ json: firstPage(matchingOrders, pageSize) });
    }
  );

  for (const order of orders) {
    await mockOrderReads(page, order.id, () => order);
    await page.route(apiRoute(apiEndpoints.orderShipments(order.id)), (route) => {
      if (route.request().method() !== "GET") return route.fallback();
      return route.fulfill({ status: 404, json: { message: "Shipment not found" } });
    });
    await page.route(apiRoute(apiEndpoints.orderStatus(order.id)), (route) => {
      if (route.request().method() !== "PUT") return route.fallback();
      statusUpdates += 1;
      order.status = route.request().postDataJSON();
      return route.fulfill({ json: order });
    });
  }

  return () => statusUpdates;
}
