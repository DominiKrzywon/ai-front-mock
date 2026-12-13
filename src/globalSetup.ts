import { saveAuthState, signInViaApi } from "@helpers/auth";
import { demoAdminUser, demoClientUser, requiredEnv } from "@helpers/users";
import { request } from "@playwright/test";

export default async function globalSetup(): Promise<void> {
  const baseURL = requiredEnv("BASE_URL");
  const context = await request.newContext({ baseURL });

  try {
    for (const credentials of [demoClientUser, demoAdminUser]) {
      const session = await signInViaApi(context, credentials);
      await saveAuthState(session, baseURL, credentials.role);
    }
  } finally {
    await context.dispose();
  }
}
