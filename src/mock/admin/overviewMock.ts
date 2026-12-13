import { apiEndpoints } from "@helpers/apiEndpoints";
import { mockGet } from "@helpers/apiRequests";
import type { Page } from "@playwright/test";
import type { Order } from "@typings/checkout";
import type { Product } from "@typings/product";
import { firstPage } from "./pagination";

const pageSize = 50;

export async function mockOverview(page: Page, products: Product[], orders: Order[]): Promise<void> {
  await mockGet(page, apiEndpoints.products, () => products);
  await mockGet(page, `${apiEndpoints.adminOrders}?page=0&size=${pageSize}`, () => firstPage(orders, pageSize));
}
