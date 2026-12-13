import type { InventoryItem, InventoryMovement, InventoryMovementSeed } from "@typings/inventory";
import { ProductCategory } from "../enums/productCategory";

export function inventoryItem(availableQuantity: number, stockStatus: InventoryItem["stockStatus"]): InventoryItem {
  return {
    productId: 9001,
    name: "Mock cable",
    category: ProductCategory.ELECTRONICS,
    lastChangedAt: "2026-01-02T03:04:05Z",
    availableQuantity,
    stockStatus,
  };
}

export function adjustmentMovement(productId: number): InventoryMovementSeed {
  return {
    id: 901,
    productId,
    orderId: null,
    type: "ADMIN_ADJUSTMENT",
    actor: "mock-admin",
    createdAt: "2026-01-02T04:04:05Z",
  };
}

export function initialMovement(item: InventoryItem): InventoryMovement {
  return {
    id: 901,
    productId: item.productId,
    orderId: null,
    type: "INITIAL_STOCK",
    delta: item.availableQuantity,
    quantityAfter: item.availableQuantity,
    actor: "mock-admin",
    reason: "Set opening stock",
    requestId: null,
    createdAt: item.lastChangedAt,
  };
}
