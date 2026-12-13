import { BasePage } from "@pages/basePage";
import type { Locator, Page } from "@playwright/test";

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
}
