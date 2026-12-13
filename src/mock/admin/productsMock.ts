import { apiEndpoints, apiRoute } from "@helpers/apiEndpoints";
import { mockGet } from "@helpers/apiRequests";
import type { Page } from "@playwright/test";
import type { Product } from "@typings/product";

export async function mockProductDeletion(page: Page, product: Product, status: 204 | 409): Promise<() => number> {
  let products = [product];
  let attempts = 0;

  await mockGet(page, apiEndpoints.products, () => products);

  await page.route(apiRoute(apiEndpoints.productDetails(product.id)), (route) => {
    if (route.request().method() !== "DELETE") return route.fallback();
    attempts += 1;
    if (status === 409) {
      return route.fulfill({ status, json: { message: "Product is referenced by an order" } });
    }

    products = [];
    return route.fulfill({ status });
  });

  return () => attempts;
}
