import { apiEndpoints, apiRoute } from "@helpers/apiEndpoints";
import { firstPage } from "@helpers/pagination";
import { BasePage } from "@pages/basePage";
import type { Locator, Page } from "@playwright/test";
import type {
  AdminPageResult,
  InventoryAdjustment,
  InventoryItem,
  InventoryMovement,
  InventoryMovementSeed,
} from "@typings/admin";

const pageSize = 20;
const lowStockThreshold = 5;

type AdjustmentResult =
  | {
      status: 201;
      movement: InventoryMovementSeed;
      stockStatus: InventoryItem["stockStatus"];
    }
  | { status: 409; message: string };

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

  async mockInventory(
    initialItem: InventoryItem,
    initialMovements: InventoryMovement[],
    adjustment: AdjustmentResult
  ): Promise<() => number> {
    const { productId } = initialItem;
    let item = initialItem;
    let movements = [...initialMovements];
    let attempts = 0;
    const paging = `page=0&size=${pageSize}`;
    const threshold = `lowStockThreshold=${lowStockThreshold}`;

    await this.mockInventoryRead(`${apiEndpoints.adminInventory}?${paging}&${threshold}`, () =>
      firstPage([item], pageSize)
    );
    await this.mockInventoryRead(`${apiEndpoints.inventoryItem(productId)}?${threshold}`, () => item);
    await this.mockInventoryRead(`${apiEndpoints.inventoryMovements(productId)}?${paging}`, () =>
      firstPage(movements, pageSize)
    );

    await this.page.route(apiRoute(apiEndpoints.inventoryAdjustments(productId)), (route) => {
      const request = route.request();
      if (request.method() !== "POST") return route.fallback();
      attempts += 1;
      if (adjustment.status === 409) {
        return route.fulfill({ status: adjustment.status, json: { message: adjustment.message } });
      }

      const { delta, reason, requestId }: InventoryAdjustment = request.postDataJSON();
      const quantityAfter = item.availableQuantity + delta;
      const movement: InventoryMovement = { ...adjustment.movement, delta, reason, requestId, quantityAfter };
      item = {
        ...item,
        availableQuantity: quantityAfter,
        stockStatus: adjustment.stockStatus,
        lastChangedAt: movement.createdAt,
      };
      movements = [movement, ...movements];
      return route.fulfill({ status: adjustment.status, json: movement });
    });

    return () => attempts;
  }

  private async mockInventoryRead(
    endpoint: string,
    read: () => InventoryItem | AdminPageResult<unknown>
  ): Promise<void> {
    await this.page.route(apiRoute(endpoint), (route) => {
      if (route.request().method() !== "GET") return route.fallback();
      return route.fulfill({ json: read() });
    });
  }
}
