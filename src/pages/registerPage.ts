import { BasePage } from "@pages/basePage";
import type { Locator, Page } from "@playwright/test";
import type { Registration } from "@typings/registration";

export class RegisterPage extends BasePage {
  readonly submitButton: Locator;
  readonly feedback: Locator;

  constructor(page: Page) {
    super(page, "/register");
    this.submitButton = page.getByTestId("register-submit-button");
    this.feedback = this.toastViewport.getByTestId("toast-description");
  }

  input(field: keyof Registration): Locator {
    return this.page.getByTestId(`register-${field.toLowerCase()}-input`);
  }

  fieldError(field: keyof Registration): Locator {
    return this.page.getByTestId(`register-${field.toLowerCase()}-error`);
  }

  async fill({ username, email, password, firstName, lastName }: Registration): Promise<void> {
    await this.input("username").fill(username);
    await this.input("email").fill(email);
    await this.input("password").fill(password);
    await this.input("firstName").fill(firstName);
    await this.input("lastName").fill(lastName);
  }
}
