import { apiEndpoints } from "@helpers/apiEndpoints";
import type { BrowserContext } from "@playwright/test";
import { adminShellResponses } from "./admin/shellMock";

export async function guardRequests(
  context: BrowserContext,
  area: "admin" | "checkout" | "register"
): Promise<string[]> {
  const unexpected: string[] = [];
  const shell = area === "admin" ? adminShellResponses() : undefined;

  await context.route("**/*", (route) => {
    const request = route.request();
    const method = request.method();
    const url = new URL(request.url());
    const response = shell?.[url.href];
    if (method === "GET" && response) return route.fulfill({ json: response });

    const registration = area === "register" && url.pathname === apiEndpoints.signUp;
    const adminApi = area === "admin" && url.pathname.startsWith("/api/");
    const read = method === "GET" || method === "HEAD";
    if (!registration && (method === "OPTIONS" || (read && !adminApi))) return route.continue();

    unexpected.push(`${method} ${url.pathname}${area === "admin" ? url.search : ""}`);
    return route.abort("blockedbyclient");
  });

  return unexpected;
}
