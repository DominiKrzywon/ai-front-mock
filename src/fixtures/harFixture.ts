import { test as base } from "@playwright/test";

export const test = base.extend({
  contextOptions: async ({ contextOptions }, use, testInfo) => {
    await use({
      ...contextOptions,
      recordHar: {
        path: testInfo.outputPath("network.har"),
        mode: "minimal",
        content: "embed",
      },
    });
  },
});
