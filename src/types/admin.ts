import type { InventoryMovementType } from "../enums/inventoryMovementType";
import type { StockStatus } from "../enums/stockStatus";

export type AdminPageResult<T> = {
  content: T[];
  pageNumber: number;
  pageSize: number;
  totalElements: number;
  totalPages: number;
};

export type InventoryItem = {
  productId: number;
  name: string;
  category: string;
  availableQuantity: number;
  stockStatus: StockStatus;
  lastChangedAt: string;
};

export type InventoryAdjustment = {
  delta: number;
  reason: string;
  requestId: string;
};

export type InventoryMovement = {
  id: number;
  productId: number;
  orderId: number | null;
  type: InventoryMovementType;
  delta: number;
  quantityAfter: number;
  actor: string;
  reason: string;
  requestId: string | null;
  createdAt: string;
};

export type InventoryMovementSeed = Pick<
  InventoryMovement,
  "id" | "productId" | "orderId" | "type" | "actor" | "createdAt"
>;
