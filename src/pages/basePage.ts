import { apiEndpoints, apiRoute } from "@helpers/apiEndpoints";
import type { Page } from "@playwright/test";

export abstract class BasePage {
  protected constructor(
    protected readonly page: Page,
    private readonly path: string
  ) {}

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
