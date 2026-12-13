import { BasePage } from "@pages/basePage";
import type { Locator, Page } from "@playwright/test";

export class AdminInventoryPage extends BasePage {
  readonly selectedName: Locator;
  readonly selectedQuantity: Locator;
  readonly selectedStatus: Locator;
  readonly deltaInput: Locator;
  readonly reasonInput: Locator;
  readonly adjustmentError: Locator;
  readonly movementRows: Locator;
  readonly buttons: { applyAdjustment: Locator };
  readonly links: { product: (productId: number) => Locator };

  constructor(page: Page) {
    super(page, "/admin/inventory");
    this.selectedName = page.getByTestId("inventory-selected-name");
    this.selectedQuantity = page.getByTestId("inventory-selected-quantity");
    this.selectedStatus = page.getByTestId("inventory-selected-status");
    this.deltaInput = page.getByTestId("inventory-delta");
    this.reasonInput = page.getByTestId("inventory-reason");
    this.adjustmentError = page.getByTestId("inventory-adjustment-error");
    this.movementRows = page.getByTestId("inventory-movements").getByTestId(/^inventory-movement-\d+$/);
    this.buttons = { applyAdjustment: page.getByTestId("inventory-apply-adjustment") };
    this.links = { product: (productId) => page.getByTestId(`inventory-row-link-${productId}`) };
  }

  productQuantityCell(productId: number, quantity: number): Locator {
    return this.page.getByTestId(`inventory-row-${productId}`).getByRole("cell", {
      name: String(quantity),
      exact: true,
    });
  }

  movement(id: number): Locator {
    return this.page.getByTestId(`inventory-movement-${id}`);
  }

  async applyAdjustment(delta: number, reason: string): Promise<void> {
    await this.deltaInput.fill(String(delta));
    await this.reasonInput.fill(reason);
    await this.buttons.applyAdjustment.click();
  }
}
