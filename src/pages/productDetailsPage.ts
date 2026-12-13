import { apiEndpoints, apiRoute } from "@helpers/apiEndpoints";
import { BasePage } from "@pages/basePage";
import type { Locator, Page } from "@playwright/test";
import type { Product } from "@typings/product";

export class ProductDetailsPage extends BasePage {
  readonly title: Locator;
  readonly notFoundHeading: Locator;
  readonly backToProductsLink: Locator;
  readonly retryButton: Locator;
  readonly cartErrorToast: Locator;
  readonly addToCartButton: Locator;
  readonly decreaseQuantityButton: Locator;
  readonly increaseQuantityButton: Locator;

  constructor(page: Page) {
    super(page, "/products");

    const main = page.getByRole("main");
    const error = main.getByRole("alert");

    this.title = main.getByRole("heading", { level: 1 });
    this.notFoundHeading = error.getByRole("heading");
    this.backToProductsLink = error.getByRole("link", { name: "Back to Products", exact: true });
    this.retryButton = error.getByRole("button", { name: "Retry", exact: true });
    this.cartErrorToast = page.getByTestId("toast-viewport").getByTestId("toast-description");
    this.addToCartButton = main.getByTestId("add-to-cart");
    this.decreaseQuantityButton = main.getByTestId("decrease-quantity");
    this.increaseQuantityButton = main.getByTestId("increase-quantity");
  }

  notFoundMessage(text: string): Locator {
    return this.page.getByRole("main").getByRole("alert").getByText(text, { exact: true });
  }

  outOfStockLabel(text: string): Locator {
    return this.page.getByRole("main").getByText(text, { exact: true });
  }

  async gotoProduct(id: number): Promise<void> {
    await this.page.goto(`${this.path}/${id}`);
  }

  async mockProductNotFound(id: number): Promise<void> {
    await this.mockProductResponse(id, 404, {});
  }

  async mockProduct(product: Product): Promise<void> {
    await this.mockProductResponse(product.id, 200, product);
  }

  async mockProductOutOfStock(id: number): Promise<void> {
    await this.page.route(apiRoute(apiEndpoints.productDetails(id)), async (route) => {
      if (route.request().method() !== "GET") return route.fallback();

      const response = await route.fetch();
      if (!response.ok()) return route.fulfill({ response });

      const product: Product = await response.json();
      return route.fulfill({ response, json: { ...product, stockQuantity: 0 } });
    });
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
