import { defineConfig, devices } from "@playwright/test";
import { config } from "dotenv";

config({ path: "./config/.env.local", quiet: true });

const { BASE_URL: baseURL, API_URL: apiURL } = process.env;

export default defineConfig({
  testDir: "./src/tests",
  globalSetup: "./src/globalSetup.ts",
  outputDir: "./test-results",
  preserveOutput: "failures-only",
  fullyParallel: true,
  retries: 0,
  workers: 2,
  reporter: process.env.CI ? "blob" : "html",
  ...(apiURL && { metadata: { apiURL } }),
  use: {
    ...(baseURL && { baseURL }),
    ...devices["Desktop Chrome"],
    channel: "chrome",
    trace: process.env.CI ? "retain-on-failure" : "on",
    screenshot: process.env.CI ? "only-on-failure" : "on",
    video: "off",
  },
  projects: [
    { name: "login", grep: /@login\b/ },
    { name: "register", grep: /@register\b/ },
    { name: "products", grep: /@products\b/ },
    { name: "cart", grep: /@cart\b/ },
    { name: "checkout", grep: /@checkout\b/ },
    { name: "admin", grep: /@admin\b/ },
    { name: "errors", grep: /@errors\b/ },
  ],
});
