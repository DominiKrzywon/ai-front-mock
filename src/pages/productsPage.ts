import { fileURLToPath } from "node:url";
import { apiEndpoints, apiRoute } from "@helpers/apiEndpoints";
import { BasePage } from "@pages/basePage";
import type { Locator, Page } from "@playwright/test";
import type { Product } from "@typings/product";

const pageSize = 12;
const productsHarPath = fileURLToPath(new URL("../hars/network.har", import.meta.url));
const productsMockPath = fileURLToPath(new URL("../mock/products.json", import.meta.url));

function searchResponse(results: Product[]) {
  const productsByCategory = Map.groupBy(results, (product) => product.category);
  const categories = Array.from(productsByCategory, ([value, matches]) => ({ value, count: matches.length }));
  const prices = results.map((product) => product.price);
  const priceRange = prices.length ? { min: Math.min(...prices), max: Math.max(...prices) } : { min: 0, max: 0 };
  return {
    content: results,
    pageNumber: 0,
    pageSize,
    totalElements: results.length,
    totalPages: Math.ceil(results.length / pageSize),
    facets: {
      categories,
      priceRange,
      inStockCount: results.filter((product) => product.stockQuantity > 0).length,
    },
  };
}

export class ProductsPage extends BasePage {
  readonly title: Locator;
  readonly productNames: Locator;
  readonly productDescriptions: Locator;
  readonly searchInput: Locator;
  readonly clearSearchButton: Locator;
  readonly emptyState: Locator;
  readonly emptyCategoriesMessage: Locator;
  readonly categoryItems: Locator;
  readonly countSummary: Locator;
  readonly retryButton: Locator;

  constructor(page: Page) {
    super(page, "/products");

    this.title = page.getByRole("heading", { name: "Products", level: 1, exact: true });
    this.productNames = page.getByTestId("product-name");
    this.productDescriptions = page.getByTestId("product-description");
    this.searchInput = page.getByTestId("product-search");
    this.clearSearchButton = page.getByTestId("clear-search");
    this.emptyState = page.getByText("No products found", { exact: true });
    const categoryFilter = page.getByRole("group", { name: "Categories", exact: true });
    this.emptyCategoriesMessage = categoryFilter.getByText("No categories match", { exact: true });
    this.categoryItems = categoryFilter.getByRole("listitem");
    this.countSummary = page.getByTestId("products-count-summary");
    this.retryButton = page.getByRole("button", { name: "Retry", exact: true });
  }

  loadError(text: string): Locator {
    return this.page.getByRole("alert").filter({ hasText: text });
  }

  searchStatus(text: string): Locator {
    return this.page.getByText(text, { exact: true });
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

  private searchRoute(apiURL?: string, query = `page=0&size=${pageSize}`): string {
    return apiRoute(`${apiEndpoints.productsSearch}?${query}`, apiURL);
  }

  async mockSearchError(status: 404 | 500): Promise<void> {
    const message = status === 404 ? "Not Found" : "Internal Server Error";
    await this.page.route(this.searchRoute(), (route) => {
      if (route.request().method() !== "GET") return route.fallback();
      return route.fulfill({ status, json: { message } });
    });
  }

  async mockSearchNetworkError(): Promise<void> {
    await this.page.route(this.searchRoute(), (route) => {
      if (route.request().method() !== "GET") return route.fallback();
      return route.abort();
    });
  }

  async mockSearchNetworkErrorThenSuccess(failedAttempts = 2): Promise<void> {
    let attempts = 0;
    await this.page.route(this.searchRoute(), (route) => {
      attempts += 1;
      return attempts <= failedAttempts ? route.abort() : route.fulfill({ path: productsMockPath });
    });
  }

  async mockProducts(products: Product[]): Promise<void> {
    await this.page.route(this.searchRoute(), (route) => route.fulfill({ json: products }));
  }

  async mockProductsFromHar(): Promise<void> {
    await this.page.routeFromHAR(productsHarPath, { url: this.searchRoute() });
  }

  async mockProductsFromJson(): Promise<void> {
    await this.page.route(this.searchRoute(), (route) => {
      if (route.request().method() !== "GET") return route.fallback();
      return route.fulfill({ path: productsMockPath });
    });
  }

  async mockSearch(
    products: Product[],
    resultsByQuery?: ReadonlyMap<string, Product[]>,
    apiURL?: string
  ): Promise<void> {
    const searchRoute = this.searchRoute(apiURL, resultsByQuery ? "**" : undefined);
    await this.page.route(searchRoute, (route) => {
      if (route.request().method() !== "GET") return route.fallback();

      const { searchParams } = new URL(route.request().url());
      if (searchParams.get("page") !== "0" || searchParams.get("size") !== String(pageSize)) return route.fallback();

      const query = searchParams.get("q");
      const results = resultsByQuery && query !== null ? resultsByQuery.get(query) : products;
      if (!results) return route.fulfill({ status: 400, json: { message: "Unexpected mocked search query" } });

      return route.fulfill({ json: searchResponse(results) });
    });
  }
}
