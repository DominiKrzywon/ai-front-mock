import { apiEndpoints, apiRoute } from "@helpers/apiEndpoints";
import type { Page } from "@playwright/test";

type RegistrationResponse = { status: 201 } | { status: 400; json: { message: string } };

export async function mockRegistrationSuccess(page: Page): Promise<void> {
  await mockSubmission(page, { status: 201 });
}

export async function mockDuplicateUsername(page: Page): Promise<void> {
  await mockSubmission(page, { status: 400, json: { message: "Username is already in use" } });
}

async function mockSubmission(page: Page, response: RegistrationResponse): Promise<void> {
  await page.route(apiRoute(apiEndpoints.signUp), async (route) => {
    if (route.request().method() !== "POST") return route.fallback();

    try {
      await route.fulfill(response);
    } catch (error) {
      await route.abort("blockedbyclient").catch(() => {});
      throw error;
    }
  });
}
