import type { Page, Response } from "@playwright/test";

export async function waitForApiResponse(
  page: Page,
  method: "GET" | "POST" | "PUT" | "DELETE",
  path: string,
  action: () => Promise<unknown>
): Promise<Response> {
  const [response] = await Promise.all([
    page.waitForResponse(
      (response) => response.request().method() === method && new URL(response.url()).pathname === path
    ),
    action(),
  ]);
  return response;
}
