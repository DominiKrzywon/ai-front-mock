import { BasePage } from "@pages/basePage";
import type { Locator, Page } from "@playwright/test";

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
}
