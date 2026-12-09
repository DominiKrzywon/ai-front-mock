import type { Locator, Page } from "@playwright/test";
import type { Product } from "@typings/product";

export class ProductsPage {
  readonly title: Locator;
  readonly productNames: Locator;

  constructor(private readonly page: Page) {
    this.title = page.getByRole("heading", { name: "Products", level: 1, exact: true });
    this.productNames = page.getByTestId("product-name");
  }

  async goto(): Promise<void> {
    await this.page.goto("/products");
  }

  productByName(name: string): Locator {
    return this.productNames.filter({ hasText: name });
  }

  async mockSearch(products: Product[], apiURL = process.env.API_URL || this.page.url()): Promise<void> {
    const searchURL = new URL("/api/v1/products/search?page=0&size=12", apiURL);
    await this.page.route(searchURL.href, async (route) => {
      if (route.request().method() !== "GET") return route.fallback();

      const categories = [...new Set(products.map((product) => product.category))];
      const prices = products.map((product) => product.price);
      await route.fulfill({
        json: {
          content: products,
          pageNumber: 0,
          pageSize: 12,
          totalElements: products.length,
          totalPages: 1,
          facets: {
            categories: categories.map((value) => ({
              value,
              count: products.filter((product) => product.category === value).length,
            })),
            priceRange: { min: Math.min(...prices), max: Math.max(...prices) },
            inStockCount: products.filter((product) => product.stockQuantity > 0).length,
          },
        },
      });
    });
  }
}
