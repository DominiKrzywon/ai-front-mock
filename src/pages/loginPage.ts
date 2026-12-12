import { apiEndpoints, apiRoute } from "@helpers/apiEndpoints";
import { demoClientUser } from "@helpers/users";
import { BasePage } from "@pages/basePage";
import type { Locator, Page } from "@playwright/test";

export class LoginPage extends BasePage {
  readonly form: Locator;
  readonly usernameInput: Locator;
  readonly passwordInput: Locator;
  readonly signInButton: Locator;
  readonly forgotPasswordButton: Locator;
  readonly registerButton: Locator;

  readonly usernameError: Locator;
  readonly passwordError: Locator;
  readonly signInError: Locator;

  constructor(page: Page) {
    super(page, "/login");

    this.form = page.getByTestId("login-form");
    this.usernameInput = this.form.getByTestId("login-username-input");
    this.passwordInput = this.form.getByTestId("login-password-input");
    this.signInButton = this.form.getByTestId("login-submit-button");
    this.forgotPasswordButton = this.form.getByTestId("login-forgot-link");
    this.registerButton = this.form.getByTestId("login-register-link");

    this.usernameError = this.form.getByTestId("login-username-error");
    this.passwordError = this.form.getByTestId("login-password-error");
    this.signInError = page.getByTestId("toast-viewport").getByTestId("toast-description");
  }

  async submit(): Promise<void> {
    await this.signInButton.click();
  }

  async login(username = demoClientUser.username, password = demoClientUser.password): Promise<void> {
    await this.usernameInput.fill(username);
    await this.passwordInput.fill(password);
    await this.submit();
  }

  async mockSignInUnauthorized(): Promise<void> {
    await this.page.route(apiRoute(apiEndpoints.signIn), (route) => {
      if (route.request().method() !== "POST") return route.fallback();
      return route.fulfill({ status: 401, json: { message: "Invalid username/password" } });
    });
  }
}
