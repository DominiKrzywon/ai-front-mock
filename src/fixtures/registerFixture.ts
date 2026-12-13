import { test as base } from "@fixtures/loginFixture";
import { guardRequests } from "@mock/requestGuard";
import { RegisterPage } from "@pages/registerPage";
import { expect } from "@playwright/test";

type Pages = {
  registerPage: RegisterPage;
};

export const test = base.extend<Pages & { registerRequestGuard: undefined }>({
  serviceWorkers: "block",
  registerPage: async ({ page }, use) => {
    await use(new RegisterPage(page));
  },
  registerRequestGuard: [
    async ({ context }, use) => {
      const blockedRequests = await guardRequests(context, "register");
      await use(undefined);

      expect(blockedRequests, "Registration requests and browser mutations must be mocked").toEqual([]);
    },
    { auto: true },
  ],
});
