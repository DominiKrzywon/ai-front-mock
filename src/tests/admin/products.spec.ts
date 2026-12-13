import { test } from "@fixtures/adminFixture";
import { apiEndpoints } from "@helpers/apiEndpoints";
import { generateProduct } from "@helpers/productsGenerator";
import { waitForApiResponse } from "@helpers/waitForApiResponse";
import { mockProductDeletion } from "@mock/admin/productsMock";
import { expect } from "@playwright/test";

test.describe("Admin products", { tag: "@admin" }, () => {
  test("a confirmed deletion removes the product from the list", async ({ page, adminProductsPage }) => {
    // Arrange
    const expectedConfirmation = "Are you sure you want to delete this product?";
    const expectedEmptyMessage = "No products found";
    const product = generateProduct(9001, { name: "Mock cable" });
    const deleteAttempts = await mockProductDeletion(page, product, 204);
    await adminProductsPage.goto();
    await expect(adminProductsPage.productRow(product.id)).toContainText(product.name);

    // Act
    const [confirmation, response] = await Promise.all([
      adminProductsPage.acceptDeleteConfirmation(),
      waitForApiResponse(page, "DELETE", apiEndpoints.productDetails(product.id), () =>
        adminProductsPage.buttons.delete(product.id).click()
      ),
    ]);

    // Assert
    expect(confirmation).toBe(expectedConfirmation);
    expect(response.status()).toBe(204);
    await expect(adminProductsPage.productRow(product.id)).toHaveCount(0);
    await expect(adminProductsPage.emptyState).toContainText(expectedEmptyMessage);
    expect(deleteAttempts()).toBe(1);
  });

  test("a deletion conflict alerts the admin and keeps the product", async ({ page, adminProductsPage }) => {
    // Arrange
    const expectedConfirmation = "Are you sure you want to delete this product?";
    const expectedAlert = "Failed to delete product. Please try again.";
    const product = generateProduct(9001, { name: "Mock cable" });
    const deleteAttempts = await mockProductDeletion(page, product, 409);
    await adminProductsPage.goto();

    // Act
    const [confirmation, alert, response] = await Promise.all([
      adminProductsPage.acceptDeleteConfirmation(),
      adminProductsPage.dismissDeleteFailure(),
      waitForApiResponse(page, "DELETE", apiEndpoints.productDetails(product.id), () =>
        adminProductsPage.buttons.delete(product.id).click()
      ),
    ]);

    // Assert
    expect(confirmation).toBe(expectedConfirmation);
    expect(alert).toBe(expectedAlert);
    expect(response.status()).toBe(409);
    await expect(adminProductsPage.productRow(product.id)).toContainText(product.name);
    expect(deleteAttempts()).toBe(1);
  });
});
