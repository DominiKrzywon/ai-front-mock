import { test } from "@fixtures/adminFixture";
import { apiEndpoints } from "@helpers/apiEndpoints";
import { waitForApiResponse } from "@helpers/waitForApiResponse";
import { expect } from "@playwright/test";
import type { InventoryItem, InventoryMovement } from "@typings/admin";
import { InventoryMovementType } from "../../enums/inventoryMovementType";
import { ProductCategory } from "../../enums/productCategory";
import { StockStatus } from "../../enums/stockStatus";

const initialDate = "2026-01-02T03:04:05Z";
const product = {
  productId: 9001,
  name: "Mock cable",
  category: ProductCategory.ELECTRONICS,
  lastChangedAt: initialDate,
};
const requestIdPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

test.describe("Admin inventory", { tag: "@admin" }, () => {
  test("a stock adjustment updates availability and records a movement", async ({ page, adminInventoryPage }) => {
    // Arrange
    const expectedStockStatus = "In stock";
    const expectedQuantity = 8;
    const expectedMovementType = /admin adjustment/i;
    const reason = "Mock recount";
    const delta = 5;
    const item: InventoryItem = {
      ...product,
      availableQuantity: 3,
      stockStatus: StockStatus.LOW_STOCK,
    };
    const movement = {
      id: 901,
      productId: item.productId,
      orderId: null,
      type: InventoryMovementType.ADMIN_ADJUSTMENT,
      actor: "mock-admin",
      createdAt: "2026-01-02T04:04:05Z",
    };
    const adjustmentAttempts = await adminInventoryPage.mockInventory(item, [], {
      status: 201,
      movement,
      stockStatus: StockStatus.IN_STOCK,
    });
    await adminInventoryPage.goto();
    await adminInventoryPage.links.product(item.productId).click();
    await expect(page).toHaveURL(`/admin/inventory/${item.productId}`);
    await expect(adminInventoryPage.selectedName).toHaveText(item.name);
    await expect(adminInventoryPage.selectedQuantity).toHaveText(String(item.availableQuantity));
    await expect(adminInventoryPage.movementRows).toHaveCount(0);

    // Act
    const response = await waitForApiResponse(page, "POST", apiEndpoints.inventoryAdjustments(item.productId), () =>
      adminInventoryPage.applyAdjustment(delta, reason)
    );

    // Assert
    expect(response.status()).toBe(201);
    expect(response.request().postDataJSON()).toEqual({
      delta,
      reason,
      requestId: expect.stringMatching(requestIdPattern),
    });
    await expect(adminInventoryPage.productQuantityCell(item.productId, expectedQuantity)).toBeVisible();
    await expect(adminInventoryPage.selectedQuantity).toHaveText(String(expectedQuantity));
    await expect(adminInventoryPage.selectedStatus).toHaveText(expectedStockStatus);
    await expect(adminInventoryPage.movement(movement.id)).toContainText(expectedMovementType);
    await expect(adminInventoryPage.movement(movement.id)).toContainText(`+${delta}`);
    await expect(adminInventoryPage.movement(movement.id)).toContainText(reason);
    await expect(adminInventoryPage.movementRows).toHaveCount(1);
    expect(adjustmentAttempts()).toBe(1);
  });

  test("an adjustment conflict preserves availability and movement history", async ({ page, adminInventoryPage }) => {
    // Arrange
    const expectedStockStatus = "In stock";
    const expectedConflictMessage =
      "This adjustment conflicts with the current inventory state. Review the quantity and retry the same adjustment if it is still valid.";
    const delta = -9;
    const reason = "Mock excessive adjustment";
    const item: InventoryItem = {
      ...product,
      availableQuantity: 8,
      stockStatus: StockStatus.IN_STOCK,
    };
    const originalMovement: InventoryMovement = {
      id: 901,
      productId: item.productId,
      orderId: null,
      type: InventoryMovementType.INITIAL_STOCK,
      delta: item.availableQuantity,
      quantityAfter: item.availableQuantity,
      actor: "mock-admin",
      reason: "Set opening stock",
      requestId: null,
      createdAt: initialDate,
    };
    const adjustmentAttempts = await adminInventoryPage.mockInventory(item, [originalMovement], {
      status: 409,
      message: "Adjustment would make stock negative",
    });
    await adminInventoryPage.goto();
    await adminInventoryPage.links.product(item.productId).click();
    await expect(adminInventoryPage.selectedName).toHaveText(item.name);
    await expect(adminInventoryPage.movement(originalMovement.id)).toContainText(originalMovement.reason);

    // Act
    const response = await waitForApiResponse(page, "POST", apiEndpoints.inventoryAdjustments(item.productId), () =>
      adminInventoryPage.applyAdjustment(delta, reason)
    );

    // Assert
    expect(response.status()).toBe(409);
    expect(response.request().postDataJSON()).toEqual({
      delta,
      reason,
      requestId: expect.stringMatching(requestIdPattern),
    });
    await expect(adminInventoryPage.adjustmentError).toHaveText(expectedConflictMessage);
    await expect(adminInventoryPage.productQuantityCell(item.productId, item.availableQuantity)).toBeVisible();
    await expect(adminInventoryPage.selectedQuantity).toHaveText(String(item.availableQuantity));
    await expect(adminInventoryPage.selectedStatus).toHaveText(expectedStockStatus);
    await expect(adminInventoryPage.movement(originalMovement.id)).toContainText(originalMovement.reason);
    await expect(adminInventoryPage.movementRows).toHaveCount(1);
    expect(adjustmentAttempts()).toBe(1);
  });
});
