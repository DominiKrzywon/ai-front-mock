import { apiEndpoints, apiRoute } from "@helpers/apiEndpoints";
import type { Locator, Page } from "@playwright/test";
import type { Product } from "@typings/product";

export class ProductDetailsPage {
  readonly title: Locator;
  readonly notFoundHeading: Locator;
  readonly notFoundMessage: Locator;
  readonly backToProductsLink: Locator;
  readonly retryButton: Locator;
  readonly cartErrorToast: Locator;
  readonly outOfStockLabel: Locator;
  readonly addToCartButton: Locator;
  readonly decreaseQuantityButton: Locator;
  readonly increaseQuantityButton: Locator;

  constructor(private readonly page: Page) {
    const main = page.getByRole("main");
    const error = main.getByRole("alert");

    this.title = main.getByRole("heading", { level: 1 });
    this.notFoundHeading = error.getByRole("heading", { name: "Product not found", exact: true });
    this.notFoundMessage = error.getByText("This product does not exist or may have been removed.", { exact: true });
    this.backToProductsLink = error.getByRole("link", { name: "Back to Products", exact: true });
    this.retryButton = error.getByRole("button", { name: "Retry", exact: true });
    this.cartErrorToast = page.getByTestId("toast-viewport").getByTestId("toast-description");
    this.outOfStockLabel = main.getByText("Out of stock", { exact: true });
    this.addToCartButton = main.getByTestId("add-to-cart");
    this.decreaseQuantityButton = main.getByTestId("decrease-quantity");
    this.increaseQuantityButton = main.getByTestId("increase-quantity");
  }

  async goto(id: number): Promise<void> {
    await this.page.goto(`/products/${id}`);
  }

  async mockProductNotFound(id: number): Promise<void> {
    await this.mockProductResponse(id, 404, {});
  }

  async mockProduct(product: Product): Promise<void> {
    await this.mockProductResponse(product.id, 200, product);
  }

  async mockAddToCartError(): Promise<void> {
    await this.page.route(apiRoute(apiEndpoints.cartItems), (route) => {
      if (route.request().method() !== "POST") return route.fallback();
      return route.fulfill({ status: 500, json: { message: "Unable to add product to cart" } });
    });
  }

  private async mockProductResponse(
    id: number,
    status: 200 | 404,
    json: Product | Record<string, never>
  ): Promise<void> {
    await this.page.route(apiRoute(apiEndpoints.productDetails(id)), (route) => {
      if (route.request().method() !== "GET") return route.fallback();
      return route.fulfill({ status, json });
    });
  }
}
