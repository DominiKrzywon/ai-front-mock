import { apiEndpoints, apiRoute } from "@helpers/apiEndpoints";
import { firstPage } from "@helpers/pagination";
import { BasePage } from "@pages/basePage";
import type { Locator, Page } from "@playwright/test";
import type { Order } from "@typings/checkout";
import type { OrderStatus } from "../enums/orderStatus";

const pageSize = 10;

export class AdminOrdersPage extends BasePage {
  readonly title: Locator;
  readonly statusFilter: Locator;
  readonly emptyOrders: Locator;
  readonly detailTitle: Locator;
  readonly detailStatus: Locator;
  readonly detailStatusSelect: Locator;
  readonly updateStatusButton: Locator;

  constructor(page: Page) {
    super(page, "/admin/orders");
    this.title = page.getByTestId("admin-order-list-title");
    this.statusFilter = page.getByTestId("admin-order-list-status-filter");
    this.emptyOrders = page.getByTestId("admin-order-list-empty");
    this.detailTitle = page.getByTestId("order-details-title");
    this.detailStatus = page.getByTestId("order-details-status");
    this.detailStatusSelect = page.getByTestId("order-details-status-select");
    this.updateStatusButton = page.getByTestId("order-details-update-status-button");
  }

  detailsLink(orderId: number): Locator {
    return this.page.getByTestId(`admin-order-details-${orderId}`);
  }

  listStatus(orderId: number): Locator {
    return this.page.getByTestId(`admin-order-status-${orderId}`);
  }

  async mockOrders(initialOrders: readonly Order[]): Promise<() => number> {
    const orders = initialOrders.map((order) => ({ ...order }));
    const listUrl = new URL(apiRoute(apiEndpoints.adminOrders));
    let statusUpdates = 0;

    await this.page.route(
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
      await this.page.route(apiRoute(apiEndpoints.order(order.id)), (route) => {
        if (route.request().method() !== "GET") return route.fallback();
        return route.fulfill({ json: order });
      });
      await this.page.route(apiRoute(apiEndpoints.orderPayments(order.id)), (route) => {
        if (route.request().method() !== "GET") return route.fallback();
        return route.fulfill({ json: [] });
      });
      await this.page.route(apiRoute(apiEndpoints.orderShipments(order.id)), (route) => {
        if (route.request().method() !== "GET") return route.fallback();
        return route.fulfill({ status: 404, json: { message: "Shipment not found" } });
      });
      await this.page.route(apiRoute(apiEndpoints.orderStatus(order.id)), (route) => {
        if (route.request().method() !== "PUT") return route.fallback();
        statusUpdates += 1;
        const status: OrderStatus = route.request().postDataJSON();
        order.status = status;
        return route.fulfill({ json: order });
      });
    }

    return () => statusUpdates;
  }
}
