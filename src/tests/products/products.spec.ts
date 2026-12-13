import { test } from "@fixtures/loginFixture";
import { generateProduct, generateProducts } from "@helpers/productsGenerator";
import type { ProductsPage } from "@pages/productsPage";
import { expect } from "@playwright/test";
import type { Product } from "@typings/product";

test.describe("Products catalog", { tag: "@products" }, () => {
  test("Products page is visible and data are from real page", async ({ productsPage }) => {
    const expectedProductsCountMessage = "8 products match";
    await productsPage.goto();

    await expect(productsPage.title).toBeVisible();
    await expect(productsPage.productNames).toHaveCount(8);
    await expect(productsPage.countSummary).toContainText(expectedProductsCountMessage);
  });

  test("the products page displays the search results recorded in HAR", async ({ productsPage }) => {
    const expectedNames = [
      "Sony WH-1000XM4",
      "Apple Watch Series 7",
      "Clean Code",
      "Ninja Foodi 9-in-1",
      "PlayStation 5",
      "MacBook Pro 14",
      "Samsung Galaxy S21",
      "iPhone 13 Pro",
    ];
    await productsPage.mockProductsFromHar();
    await productsPage.goto();

    await expect(productsPage.title).toBeVisible();
    await expect(productsPage.productNames).toHaveText(expectedNames);
  });

  test("the products page displays the search results mocked from JSON", async ({ productsPage }) => {
    const expectedNames = [
      "Sony JP-HWDP-100%",
      "Sony JP-HWDP-100%",
      "Clean Code",
      "Ninja Foodi 9-in-1",
      "PlayStation 5",
      "MacBook Pro 14",
      "Samsung Galaxy S21",
      "iPhone 13 Pro",
    ];
    await productsPage.mockProductsFromJson();
    await productsPage.goto();

    await expect(productsPage.title).toBeVisible();
    await expect(productsPage.productNames).toHaveText(expectedNames);
    await expect(productsPage.countSummary).toContainText("8 products match");
  });

  test("the products page displays the first page of mocked search results", async ({ productsPage }) => {
    const mockedProducts: Product[] = generateProducts(8);

    await productsPage.mockSearch(mockedProducts);
    await productsPage.goto();

    await expect(productsPage.title).toBeVisible();
    await expect(productsPage.productNames).toHaveCount(8);
    for (const product of mockedProducts) {
      await expect(productsPage.productByName(product.name)).toBeVisible();
    }
  });

  test("does the catalog show an empty state when search returns no products?", async ({ productsPage }) => {
    await productsPage.mockSearch([]);
    await productsPage.goto();

    await expect(productsPage.emptyState).toBeVisible();
    await expect(productsPage.productNames).toHaveCount(0);
    await expect(productsPage.emptyCategoriesMessage).toBeVisible();
    await expect(productsPage.categoryItems).toHaveCount(0);
  });

  test("does the catalog render a product with a very long name and description?", async ({ productsPage }) => {
    const product = generateProduct(1, {
      name: "Industrial Modular Storage Cabinet ".repeat(10).trim(),
      description: "The cabinet includes adjustable shelves and reinforced mounting hardware. ".repeat(20).trim(),
    });

    await productsPage.mockSearch([product]);
    await productsPage.goto();

    await expect(productsPage.productNames).toBeVisible();
    await expect(productsPage.productNames).toHaveText(product.name);
    await expect(productsPage.productDescriptions).toBeVisible();
    await expect(productsPage.productDescriptions).toHaveText(product.description);
  });

  test("does the catalog enable Add to Cart only for the in-stock product?", async ({ productsPage }) => {
    const outOfStockProduct = generateProduct(1, { name: "Compact Desk Lamp", stockQuantity: 0 });
    const inStockProduct = generateProduct(2, { name: "Adjustable Floor Lamp", stockQuantity: 5 });

    await productsPage.mockSearch([outOfStockProduct, inStockProduct]);
    await productsPage.goto();

    const outOfStockLabel = productsPage.outOfStockLabel(outOfStockProduct.name);
    const outOfStockButton = productsPage.addToCartButton(outOfStockProduct.name);
    const inStockButton = productsPage.addToCartButton(inStockProduct.name);

    await expect(outOfStockLabel).toBeVisible();
    await expect(outOfStockLabel).toHaveText("Out of stock");
    await expect(outOfStockButton).toBeVisible();
    await expect(outOfStockButton).toBeDisabled();
    await expect(inStockButton).toBeVisible();
    await expect(inStockButton).toBeEnabled();
  });
});

test.describe("Product search", { tag: "@products" }, () => {
  const deskLamp = generateProduct(1, {
    name: "Compact Desk Lamp",
    description: "Includes an adjustable brass arm.",
  });
  const floorLamp = generateProduct(2, { name: "Arc Floor Lamp", description: "Includes a linen shade." });
  const products = [deskLamp, floorLamp];
  const productNames = products.map((product) => product.name);

  async function openCatalog(productsPage: ProductsPage, results: [string, Product[]][]) {
    await productsPage.mockSearch(products, new Map(results));
    await productsPage.goto();
    await expect(productsPage.productNames).toHaveText(productNames);
  }

  test("the catalog shows one result when searching by exact name", async ({ productsPage }) => {
    await openCatalog(productsPage, [[deskLamp.name, [deskLamp]]]);
    await productsPage.searchInput.fill(deskLamp.name);
    await expect(productsPage.productNames).toHaveText([deskLamp.name]);
  });

  test("the catalog shows one result when searching by description phrase", async ({ productsPage }) => {
    const phrase = "adjustable brass arm";
    await openCatalog(productsPage, [[phrase, [deskLamp]]]);
    await productsPage.searchInput.fill(phrase);
    await expect(productsPage.productNames).toHaveText([deskLamp.name]);
  });

  test("replacing the search term displays the new match", async ({ productsPage }) => {
    await openCatalog(productsPage, [
      [deskLamp.name, [deskLamp]],
      [floorLamp.name, [floorLamp]],
    ]);
    await productsPage.searchInput.fill(deskLamp.name);
    await expect(productsPage.productNames).toHaveText([deskLamp.name]);
    await productsPage.searchInput.fill(floorLamp.name);
    await expect(productsPage.productNames).toHaveText([floorLamp.name]);
  });

  test("clearing a search with no results restores the catalog", async ({ productsPage }) => {
    const missingProduct = "Ceramic Mixing Bowl";
    await openCatalog(productsPage, [[missingProduct, []]]);
    await productsPage.searchInput.fill(missingProduct);
    await expect(productsPage.emptyState).toBeVisible();
    await expect(productsPage.productNames).toHaveCount(0);
    await expect(productsPage.clearSearchButton).toBeVisible();

    await productsPage.clearSearchButton.click();

    await expect(productsPage.searchInput).toHaveValue("");
    await expect(productsPage.clearSearchButton).toBeHidden();
    await expect(productsPage.emptyState).toBeHidden();
    await expect(productsPage.productNames).toHaveText(productNames);
  });
});
