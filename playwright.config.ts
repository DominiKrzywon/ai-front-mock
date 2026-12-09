import { defineConfig, devices } from "@playwright/test";
import { config } from "dotenv";

config({ path: "./config/.env.local", quiet: true });

const { BASE_URL: baseURL, API_URL: apiURL } = process.env;

export default defineConfig({
  testDir: "./src/tests",
  outputDir: "./test-results",
  fullyParallel: true,
  retries: 0,
  workers: 1,
  reporter: "html",
  ...(apiURL && { metadata: { apiURL } }),
  use: {
    ...(baseURL && { baseURL }),
    trace: "on-first-retry",
  },
  projects: [{ name: "mockingTests", use: { ...devices["Desktop Chrome"] } }],
});
