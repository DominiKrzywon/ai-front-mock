import { demoClientUser } from "@helpers/users";
import { BasePage } from "@pages/basePage";
import type { Locator, Page } from "@playwright/test";

export class LoginPage extends BasePage {
  readonly usernameInput: Locator;
  readonly passwordInput: Locator;
  readonly signInButton: Locator;
  readonly forgotPasswordButton: Locator;
  readonly registerButton: Locator;

  constructor(page: Page) {
    super(page, "/login");

    this.usernameInput = page.getByLabel("Username", { exact: true });
    this.passwordInput = page.getByLabel("Password", { exact: true });
    this.signInButton = page.getByRole("button", { name: "Sign in", exact: true });
    this.forgotPasswordButton = page.getByRole("button", { name: "Forgot password?" });
    this.registerButton = page.getByRole("button", { name: "Register" });
  }

  async login(username = demoClientUser.username, password = demoClientUser.password): Promise<void> {
    await this.usernameInput.fill(username);
    await this.passwordInput.fill(password);
    await this.signInButton.click();
  }
}
