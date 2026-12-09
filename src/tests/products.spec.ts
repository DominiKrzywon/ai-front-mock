import { test } from "@fixtures/loginFixture";
import { generateProducts } from "@helpers/productsGenerator";
import { expect } from "@playwright/test";
import type { Product } from "@typings/product";

test("the products page displays the first page of mocked search results", async ({ productsPage }) => {
  const mockedProducts: Product[] = generateProducts(8);

  await productsPage.mockSearch(mockedProducts);
  await productsPage.goto();

  await expect(productsPage.title).toBeVisible();
  await expect(productsPage.productNames).toHaveCount(mockedProducts.length);
  for (const product of mockedProducts) {
    await expect(productsPage.productByName(product.name)).toBeVisible();
  }
});
