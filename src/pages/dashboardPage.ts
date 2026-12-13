import { BasePage } from "@pages/basePage";
import type { Locator, Page } from "@playwright/test";

export class DashboardPage extends BasePage {
  readonly welcomeHeading: Locator;
  readonly adminLink: Locator;

  constructor(page: Page) {
    super(page, "/");

    const main = page.getByRole("main");
    const navigation = page.getByRole("navigation");

    this.welcomeHeading = main.getByRole("heading", { level: 1, name: /^Welcome,/ });
    this.adminLink = navigation.getByRole("link", { name: "Admin", exact: true });
  }
}
