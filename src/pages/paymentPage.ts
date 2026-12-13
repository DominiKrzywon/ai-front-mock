import { BasePage } from "@pages/basePage";
import type { Locator, Page } from "@playwright/test";
export class PaymentPage extends BasePage {
  readonly title: Locator;
  readonly amountDue: Locator;

  constructor(page: Page) {
    super(page, "/orders");
    this.title = page.getByTestId("payment-title");
    this.amountDue = page.getByTestId("payment-order-amount-due");
  }
}
