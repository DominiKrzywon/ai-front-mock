import { apiEndpoints, apiRoute } from "@helpers/apiEndpoints";
import { BasePage } from "@pages/basePage";
import type { Locator, Page, Route } from "@playwright/test";
import type { Order, OrderError, OrderValidationErrors, ShippingAddress, TaxPreview } from "@typings/checkout";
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

  async mockDependencies(preview: TaxPreview, beforeCurrentUser?: () => Promise<void>): Promise<void> {
    await this.page.route(apiRoute(apiEndpoints.currentUser), async (route) => {
      if (route.request().method() !== "GET") return route.fallback();
      await beforeCurrentUser?.();
      return route.fulfill({
        json: {
          id: 1,
          username: "checkout-client",
          email: "checkout@example.test",
          roles: ["ROLE_CLIENT"],
          firstName: "Checkout",
          lastName: "Client",
        },
      });
    });

    await this.page.route(apiRoute(apiEndpoints.currencies), (route) => {
      if (route.request().method() !== "GET") return route.fallback();
      return route.fulfill({
        json: [{ code: "USD", name: "US Dollar", symbol: "$", rateToUsd: 1, updatedAt: "2026-01-02T03:04:05Z" }],
      });
    });

    const taxPreviewUrl = new URL(apiRoute(apiEndpoints.cartTaxPreview));
    await this.page.route(
      (url) => url.origin === taxPreviewUrl.origin && url.pathname === taxPreviewUrl.pathname,
      (route) => {
        const request = route.request();
        if (request.method() !== "GET") return route.fallback();
        if (new URL(request.url()).searchParams.get("country") !== "Poland") {
          return route.fulfill({ status: 404, json: { message: "Country not recognised" } });
        }
        return route.fulfill({ json: preview });
      }
    );
  }

  async mockOrderSuccess(createOrder: (address: ShippingAddress) => Order | Promise<Order>): Promise<void> {
    await this.mockOrderSubmission(async (route) => {
      const order = await createOrder(route.request().postDataJSON());
      await route.fulfill({ status: 201, json: order });
    });
  }

  async mockOrderError(status: 400 | 409 | 503, json: OrderError | OrderValidationErrors): Promise<void> {
    await this.mockOrderSubmission((route) => route.fulfill({ status, json }));
  }

  async mockOrderNetworkError(): Promise<void> {
    await this.mockOrderSubmission((route) => route.abort("failed"));
  }

  private async mockOrderSubmission(handler: (route: Route) => Promise<void>): Promise<void> {
    await this.page.route(apiRoute(apiEndpoints.orders), (route) => {
      if (route.request().method() !== "POST") return route.fallback();
      return handler(route);
    });
  }
}
