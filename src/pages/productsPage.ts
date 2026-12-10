import { BasePage } from "@pages/basePage";
import type { Locator, Page } from "@playwright/test";
import type { Product } from "@typings/product";

export class ProductsPage extends BasePage {
  readonly title: Locator;
  readonly productNames: Locator;
  readonly productDescriptions: Locator;
  readonly emptyState: Locator;
  readonly emptyCategoriesMessage: Locator;
  readonly categoryItems: Locator;

  constructor(page: Page) {
    super(page, "/products");

    this.title = page.getByRole("heading", { name: "Products", level: 1, exact: true });
    this.productNames = page.getByTestId("product-name");
    this.productDescriptions = page.getByTestId("product-description");
    this.emptyState = page.getByText("No products found", { exact: true });
    const categoryFilter = page.getByRole("group", { name: "Categories", exact: true });
    this.emptyCategoriesMessage = categoryFilter.getByText("No categories match", { exact: true });
    this.categoryItems = categoryFilter.getByRole("listitem");
  }

  productByName(name: string): Locator {
    return this.productNames.filter({ hasText: name });
  }

  outOfStockLabel(productName: string): Locator {
    return this.productCard(productName).getByTestId("product-out-of-stock");
  }

  addToCartButton(productName: string): Locator {
    return this.productCard(productName).getByRole("button", { name: "Add to Cart", exact: true });
  }

  private productCard(name: string): Locator {
    return this.page.getByTestId("product-item").filter({ has: this.productByName(name) });
  }

  async mockSearch(products: Product[], apiURL = process.env.API_URL || this.page.url()): Promise<void> {
    const pageSize = 12;
    const searchURL = new URL(`/api/v1/products/search?page=0&size=${pageSize}`, apiURL);
    await this.page.route(searchURL.href, async (route) => {
      if (route.request().method() !== "GET") return route.fallback();

      const categories = [...new Set(products.map((product) => product.category))];
      const prices = products.map((product) => product.price);
      const priceRange = prices.length ? { min: Math.min(...prices), max: Math.max(...prices) } : { min: 0, max: 0 };
      await route.fulfill({
        json: {
          content: products,
          pageNumber: 0,
          pageSize,
          totalElements: products.length,
          totalPages: Math.ceil(products.length / pageSize),
          facets: {
            categories: categories.map((value) => ({
              value,
              count: products.filter((product) => product.category === value).length,
            })),
            priceRange,
            inStockCount: products.filter((product) => product.stockQuantity > 0).length,
          },
        },
      });
    });
  }
}
