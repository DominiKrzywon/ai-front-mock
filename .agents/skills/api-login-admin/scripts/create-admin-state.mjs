import { mkdir, mkdtemp, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { request } from "@playwright/test";
import { config } from "dotenv";
import { signInViaApi } from "../../../../src/helpers/auth.ts";

config({ path: "config/.env.local", quiet: true });

function requiredEnv(name) {
  const value = process.env[name];
  if (!value) throw new Error(`Set ${name} to establish an admin session.`);
  return value;
}

const baseURL = requiredEnv("BASE_URL");
const origin = new URL(baseURL).origin;
const credentials = {
  username: requiredEnv("DEMO_USER_ADMIN_USERNAME"),
  password: requiredEnv("DEMO_USER_ADMIN_PASSWORD"),
};
const api = await request.newContext({ baseURL });

try {
  const session = await signInViaApi(api, credentials);
  const { cookies } = await api.storageState();
  const localStorage = Object.entries(session).map(([name, value]) => ({ name, value }));

  await mkdir("test-results", { recursive: true });
  const directory = await mkdtemp(join("test-results", "admin-session-"));
  const filename = join(directory, "storage-state.json");
  await writeFile(filename, JSON.stringify({ cookies, origins: [{ origin, localStorage }] }), {
    flag: "wx",
    mode: 0o600,
  });
  process.stdout.write(`${filename}\n`);
} finally {
  await api.dispose();
}
