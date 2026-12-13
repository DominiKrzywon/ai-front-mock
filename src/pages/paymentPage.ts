import { apiEndpoints, apiRoute } from "@helpers/apiEndpoints";
import { BasePage } from "@pages/basePage";
import type { Locator, Page } from "@playwright/test";
import type { Order } from "@typings/checkout";

export class PaymentPage extends BasePage {
  readonly title: Locator;
  readonly amountDue: Locator;

  constructor(page: Page) {
    super(page, "/orders");
    this.title = page.getByTestId("payment-title");
    this.amountDue = page.getByTestId("payment-order-amount-due");
  }

  async mockOrderReads(id: number, getOrder: () => Order | undefined): Promise<void> {
    await this.page.route(apiRoute(apiEndpoints.order(id)), (route) => {
      if (route.request().method() !== "GET") return route.fallback();
      const order = getOrder();
      if (!order) return route.fulfill({ status: 404, json: { message: "Order not found" } });
      return route.fulfill({ json: order });
    });

    await this.page.route(apiRoute(apiEndpoints.orderPayments(id)), (route) => {
      if (route.request().method() !== "GET") return route.fallback();
      return route.fulfill({ json: [] });
    });
  }
}
