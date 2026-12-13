import { test as base } from "@fixtures/loginFixture";
import { apiEndpoints } from "@helpers/apiEndpoints";
import { RegisterPage } from "@pages/registerPage";
import { expect } from "@playwright/test";

type Pages = {
  registerPage: RegisterPage;
};

export const test = base.extend<Pages & { skipAutoLogin: boolean; registerRequestGuard: undefined }>({
  skipAutoLogin: [false, { option: true }],
  storageState: async ({ skipAutoLogin, storageState }, use) => {
    await use(skipAutoLogin ? { cookies: [], origins: [] } : storageState);
  },
  serviceWorkers: "block",
  registerPage: async ({ page }, use) => {
    await use(new RegisterPage(page));
  },
  registerRequestGuard: [
    async ({ context }, use) => {
      const blockedRequests: string[] = [];

      await context.route("**/*", (route) => {
        const request = route.request();
        const method = request.method();
        const { pathname } = new URL(request.url());
        if (pathname !== apiEndpoints.signUp && ["GET", "HEAD", "OPTIONS"].includes(method)) {
          return route.continue();
        }

        blockedRequests.push(`${method} ${pathname}`);
        return route.abort("blockedbyclient");
      });

      await use(undefined);

      expect(blockedRequests, "Registration requests and browser mutations must be mocked").toEqual([]);
    },
    { auto: true },
  ],
});
