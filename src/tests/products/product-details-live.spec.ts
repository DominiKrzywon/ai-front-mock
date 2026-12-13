import { test } from "@fixtures/loginFixture";
import { apiEndpoints } from "@helpers/apiEndpoints";
import { waitForApiResponse } from "@helpers/waitForApiResponse";
import { expect } from "@playwright/test";

test.use({ recordNetwork: false });

test.describe("Live product details", { tag: "@products" }, () => {
  test("a product with zero stock cannot be added to the cart", async ({ page, productDetailsPage }) => {
    const expectedStockLabel = "Out of stock";
    const productId = 8;
    await productDetailsPage.mockProductOutOfStock(productId);

    const response = await waitForApiResponse(page, "GET", apiEndpoints.productDetails(productId), () =>
      productDetailsPage.gotoProduct(productId)
    );

    expect(response.status()).toBe(200);
    expect(await response.json()).toMatchObject({ stockQuantity: 0 });
    await expect(productDetailsPage.outOfStockLabel(expectedStockLabel)).toBeVisible();
    await expect(productDetailsPage.addToCartButton).toBeVisible();
    await expect(productDetailsPage.addToCartButton).toBeDisabled();
    await expect(productDetailsPage.decreaseQuantityButton).toHaveCount(0);
    await expect(productDetailsPage.increaseQuantityButton).toHaveCount(0);
  });
});
