import { BasePage } from "@pages/basePage";
import type { Locator, Page } from "@playwright/test";

export class AdminOverviewPage extends BasePage {
  readonly title: Locator;
  readonly totalProducts: Locator;
  readonly totalOrders: Locator;
  readonly pendingOrders: Locator;
  readonly revenue: Locator;
  readonly recentOrders: Locator;
  readonly lowStockProducts: Locator;
  readonly noRecentOrders: Locator;
  readonly noLowStockProducts: Locator;
  readonly links: {
    products: Locator;
    orders: Locator;
    inventory: Locator;
  };

  constructor(page: Page) {
    super(page, "/admin");
    this.title = page.getByTestId("admin-dashboard-title");
    this.totalProducts = this.metricCard("Total Products");
    this.totalOrders = this.metricCard("Total Orders");
    this.pendingOrders = this.metricCard("Pending Orders");
    this.revenue = page.getByTestId("admin-dashboard-revenue-amount");
    this.recentOrders = page.getByTestId("admin-dashboard-recent-orders");
    this.lowStockProducts = page.getByTestId("admin-dashboard-low-stock-list");
    this.noRecentOrders = this.recentOrders.getByText("No orders found", { exact: true });
    this.noLowStockProducts = page.getByTestId("admin-dashboard-no-low-stock");
    this.links = {
      products: page.getByTestId("admin-dashboard-products-link"),
      orders: page.getByTestId("admin-dashboard-orders-link"),
      inventory: page.getByTestId("admin-dashboard-manage-inventory"),
    };
  }

  recentOrderStatus(id: number): Locator {
    return this.recentOrders.getByTestId(`admin-dashboard-order-status-${id}`);
  }

  private metricCard(name: string): Locator {
    return this.page.locator('[data-testid$="-card"]').filter({
      has: this.page.getByRole("heading", { name, exact: true }),
    });
  }
}
