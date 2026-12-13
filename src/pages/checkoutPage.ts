import { BasePage } from "@pages/basePage";
import type { Locator, Page } from "@playwright/test";
import type { ShippingAddress } from "@typings/checkout";
import { CheckoutField } from "../enums/checkoutField";

const fieldTestIds: Record<CheckoutField, string> = {
  [CheckoutField.STREET]: "street",
  [CheckoutField.CITY]: "city",
  [CheckoutField.STATE]: "state",
  [CheckoutField.ZIP_CODE]: "zip",
  [CheckoutField.COUNTRY]: "country",
};

export class CheckoutPage extends BasePage {
  readonly title: Locator;
  readonly loading: Locator;
  readonly submitButton: Locator;
  readonly backToCartLink: Locator;
  readonly summaryCount: Locator;
  readonly summaryTotal: Locator;
  readonly taxLabel: Locator;
  readonly taxAmount: Locator;
  readonly availabilityError: Locator;
  readonly submitError: Locator;

  constructor(page: Page) {
    super(page, "/checkout");
    this.title = page.getByTestId("checkout-title");
    this.loading = page.getByTestId("protected-route-loading");
    this.submitButton = page.getByTestId("checkout-submit-button");
    this.backToCartLink = page.getByTestId("checkout-back-button");
    this.summaryCount = page.getByTestId("checkout-items-value");
    this.summaryTotal = page.getByTestId("checkout-total-value");
    this.taxLabel = page.getByTestId("checkout-tax-label");
    this.taxAmount = page.getByTestId("checkout-tax-amount");
    this.availabilityError = page.getByTestId("checkout-availability-error");
    this.submitError = page.getByTestId("checkout-submit-error");
  }

  field(field: CheckoutField): Locator {
    return this.page.getByTestId(`checkout-${fieldTestIds[field]}-input`);
  }

  fieldError(field: CheckoutField): Locator {
    return this.page.getByTestId(`checkout-${fieldTestIds[field]}-error`);
  }

  itemTotal(productId: number): Locator {
    return this.page.getByTestId(`checkout-item-total-${productId}`);
  }

  async fillAddress(address: ShippingAddress): Promise<void> {
    for (const field of Object.values(CheckoutField)) {
      await this.field(field).fill(address[field]);
    }
  }
}
