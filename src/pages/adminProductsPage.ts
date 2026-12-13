import { apiEndpoints, apiRoute } from "@helpers/apiEndpoints";
import { BasePage } from "@pages/basePage";
import type { Locator, Page } from "@playwright/test";
import type { Product } from "@typings/product";

export class AdminProductsPage extends BasePage {
  readonly emptyState: Locator;
  readonly buttons: { delete: (productId: number) => Locator };

  constructor(page: Page) {
    super(page, "/admin/products");
    this.emptyState = page.getByTestId("admin-product-list-empty");
    this.buttons = { delete: (productId) => page.getByTestId(`admin-product-delete-${productId}`) };
  }

  productRow(productId: number): Locator {
    return this.page.getByRole("row").filter({ has: this.buttons.delete(productId) });
  }

  async acceptDeleteConfirmation(): Promise<string> {
    const dialog = await this.page.waitForEvent("dialog", (dialog) => dialog.type() === "confirm");
    await dialog.accept();
    return dialog.message();
  }

  async dismissDeleteFailure(): Promise<string> {
    const dialog = await this.page.waitForEvent("dialog", (dialog) => dialog.type() === "alert");
    await dialog.dismiss();
    return dialog.message();
  }

  async mockProductDeletion(product: Product, status: 204 | 409): Promise<() => number> {
    let products = [product];
    let attempts = 0;

    await this.page.route(apiRoute(apiEndpoints.products), (route) => {
      if (route.request().method() !== "GET") return route.fallback();
      return route.fulfill({ json: products });
    });

    await this.page.route(apiRoute(apiEndpoints.productDetails(product.id)), (route) => {
      if (route.request().method() !== "DELETE") return route.fallback();
      attempts += 1;
      if (status === 409) {
        return route.fulfill({ status, json: { message: "Product is referenced by an order" } });
      }

      products = [];
      return route.fulfill({ status });
    });

    return () => attempts;
  }
}
