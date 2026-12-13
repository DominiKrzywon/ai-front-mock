import { apiEndpoints, apiRoute } from "@helpers/apiEndpoints";
import { mockGet } from "@helpers/apiRequests";
import type { Page } from "@playwright/test";
import type { InventoryAdjustment, InventoryItem, InventoryMovement, InventoryMovementSeed } from "@typings/inventory";
import { firstPage } from "./pagination";

const pageSize = 20;
const lowStockThreshold = 5;

type AdjustmentResult =
  | {
      status: 201;
      movement: InventoryMovementSeed;
      stockStatus: InventoryItem["stockStatus"];
    }
  | { status: 409; message: string };

export async function mockInventory(
  page: Page,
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

  await mockGet(page, `${apiEndpoints.adminInventory}?${paging}&${threshold}`, () => firstPage([item], pageSize));
  await mockGet(page, `${apiEndpoints.inventoryItem(productId)}?${threshold}`, () => item);
  await mockGet(page, `${apiEndpoints.inventoryMovements(productId)}?${paging}`, () => firstPage(movements, pageSize));

  await page.route(apiRoute(apiEndpoints.inventoryAdjustments(productId)), (route) => {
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
