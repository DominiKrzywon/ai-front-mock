import { apiEndpoints, apiRoute } from "@helpers/apiEndpoints";
import type { Locator, Page } from "@playwright/test";

export abstract class BasePage {
  readonly page: Page;
  readonly toastViewport: Locator;
  readonly cartIcon: Locator;
  readonly cartCounter: Locator;

  protected constructor(
    page: Page,
    protected readonly path: string
  ) {
    this.page = page;
    this.toastViewport = page.getByTestId("toast-viewport");
    this.cartIcon = page.getByTestId("desktop-cart-icon");
    this.cartCounter = this.cartIcon.getByTestId("cart-item-count");
  }

  async goto(): Promise<void> {
    await this.page.goto(this.path);
  }

  async mockCurrentUserUnauthorized(): Promise<void> {
    await this.page.route(apiRoute(apiEndpoints.currentUser), (route) => {
      if (route.request().method() !== "GET") return route.fallback();
      return route.fulfill({ status: 401, json: { message: "Unauthorized" } });
    });
  }
}
