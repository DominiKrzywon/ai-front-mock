import { test as base } from "@playwright/test";

export const test = base.extend<{ recordNetwork: boolean }>({
  recordNetwork: [false, { option: true }],
  contextOptions: async ({ contextOptions, recordNetwork }, use, testInfo) => {
    if (!recordNetwork) return use(contextOptions);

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
