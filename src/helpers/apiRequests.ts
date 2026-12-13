import { apiEndpoints, apiRoute } from "@helpers/apiEndpoints";
import type { Page, Request } from "@playwright/test";

export function isOrderSubmission(request: Request): boolean {
  return request.method() === "POST" && request.url() === apiRoute(apiEndpoints.orders);
}

export async function mockGet(page: Page, endpoint: string, read: () => unknown): Promise<void> {
  await page.route(apiRoute(endpoint), (route) => {
    if (route.request().method() !== "GET") return route.fallback();
    return route.fulfill({ json: read() });
  });
}
