import type { Locator, Page } from "@playwright/test";

export class DashboardPage {
  readonly welcomeHeading: Locator;
  readonly productsButton: Locator;
  readonly usersButton: Locator;
  readonly profileAndOrdersButton: Locator;
  readonly openAiAssistantButton: Locator;
  readonly openTrafficMonitorButton: Locator;
  readonly generateQrCodesButton: Locator;
  readonly sendEmailsButton: Locator;
  readonly adminLink: Locator;
  readonly logoutButton: Locator;

  constructor(private readonly page: Page) {
    const main = page.getByRole("main");
    const navigation = page.getByRole("navigation");

    this.welcomeHeading = main.getByRole("heading", { level: 1, name: /^Welcome,/ });
    this.productsButton = main.getByRole("button", { name: /^Products\b/ });
    this.usersButton = main.getByRole("button", { name: /^Users\b/ });
    this.profileAndOrdersButton = main.getByRole("button", { name: /^Profile & Orders\b/ });
    this.openAiAssistantButton = main.getByRole("button", {
      name: "Open AI Assistant",
      exact: true,
    });
    this.openTrafficMonitorButton = main.getByRole("button", {
      name: "Open Traffic Monitor",
      exact: true,
    });
    this.generateQrCodesButton = main.getByRole("button", { name: "Generate QR Codes", exact: true });
    this.sendEmailsButton = main.getByRole("button", { name: "Send Emails", exact: true });
    this.adminLink = navigation.getByRole("link", { name: "Admin", exact: true });
    this.logoutButton = navigation.getByRole("button", { name: "Logout", exact: true });
  }

  async goto(): Promise<void> {
    await this.page.goto("/");
  }
}
