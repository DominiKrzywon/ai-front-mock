import { fileURLToPath } from "node:url";
import { BasePage } from "@pages/basePage";
import type { Locator, Page } from "@playwright/test";
import type { Product } from "@typings/product";

const pageSize = 12;
const productsHarPath = fileURLToPath(new URL("../hars/network.har", import.meta.url));

export class ProductsPage extends BasePage {
  readonly title: Locator;
  readonly productNames: Locator;
  readonly productDescriptions: Locator;
  readonly emptyState: Locator;
  readonly emptyCategoriesMessage: Locator;
  readonly categoryItems: Locator;
  readonly countSummary: Locator;

  constructor(page: Page) {
    super(page, "/products");

    this.title = page.getByRole("heading", { name: "Products", level: 1, exact: true });
    this.productNames = page.getByTestId("product-name");
    this.productDescriptions = page.getByTestId("product-description");
    this.emptyState = page.getByText("No products found", { exact: true });
    const categoryFilter = page.getByRole("group", { name: "Categories", exact: true });
    this.emptyCategoriesMessage = categoryFilter.getByText("No categories match", { exact: true });
    this.categoryItems = categoryFilter.getByRole("listitem");
    this.countSummary = page.getByTestId("products-count-summary");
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

  private searchURL(apiURL = process.env.API_URL): string {
    const path = `/api/v1/products/search?page=0&size=${pageSize}`;
    if (apiURL) return new URL(path, apiURL).href;

    const pageURL = this.page.url();
    return pageURL === "about:blank" ? path : new URL(path, pageURL).href;
  }

  async mockProducts(products: Product[]): Promise<void> {
    await this.page.route(this.searchURL(), (route) => route.fulfill({ json: products }));
  }

  async mockProductsFromHar(): Promise<void> {
    await this.page.routeFromHAR(productsHarPath, { url: this.searchURL() });
  }

  async mockProductsFromJson(): Promise<void> {
    const path = fileURLToPath(new URL("../mock/products.json", import.meta.url));
    await this.page.route(this.searchURL(), (route) => {
      if (route.request().method() !== "GET") return route.fallback();
      return route.fulfill({ path });
    });
  }

  async mockSearch(products: Product[], apiURL?: string): Promise<void> {
    await this.page.route(this.searchURL(apiURL), (route) => {
      if (route.request().method() !== "GET") return route.fallback();

      const productsByCategory = Map.groupBy(products, (product) => product.category);
      const categories = Array.from(productsByCategory, ([value, matches]) => ({ value, count: matches.length }));
      const prices = products.map((product) => product.price);
      const priceRange = prices.length ? { min: Math.min(...prices), max: Math.max(...prices) } : { min: 0, max: 0 };
      return route.fulfill({
        json: {
          content: products,
          pageNumber: 0,
          pageSize,
          totalElements: products.length,
          totalPages: Math.ceil(products.length / pageSize),
          facets: {
            categories,
            priceRange,
            inStockCount: products.filter((product) => product.stockQuantity > 0).length,
          },
        },
      });
    });
  }
}
