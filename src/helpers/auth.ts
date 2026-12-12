import { randomUUID } from "node:crypto";
import type { APIRequestContext, BrowserContext } from "@playwright/test";
import type { AuthSession, SignInResponse } from "@typings/authSession";
import type { Credentials } from "@typings/credentials";
import { apiEndpoints } from "./apiEndpoints.ts";

const sessionHeader = "x-client-session-id";

export async function signInViaApi(request: APIRequestContext, credentials: Credentials): Promise<AuthSession> {
  const path = apiEndpoints.signIn;
  const apiURL = process.env.API_URL;
  const clientSessionId = randomUUID();
  const response = await request.post(apiURL ? new URL(path, apiURL).href : path, {
    headers: { [sessionHeader]: clientSessionId },
    data: credentials,
  });
  if (!response.ok()) throw new Error(`API login failed with HTTP ${response.status()}.`);

  const { token, refreshToken, mfaRequired }: SignInResponse = await response.json();
  if (mfaRequired) throw new Error("API login requires an MFA challenge.");
  if (!token || !refreshToken) throw new Error("API login did not return both tokens.");

  return { token, refreshToken, clientSessionId: response.headers()[sessionHeader] || clientSessionId };
}

export async function seedAuthSession(context: BrowserContext, baseURL: string, session: AuthSession): Promise<void> {
  await context.addInitScript(
    ({ origin, session }) => {
      if (window.location.origin !== origin) return;

      const { localStorage } = window;
      if (localStorage.getItem("playwrightAuthSeeded")) return;

      localStorage.setItem("token", session.token);
      localStorage.setItem("refreshToken", session.refreshToken);
      localStorage.setItem("clientSessionId", session.clientSessionId);
      localStorage.setItem("playwrightAuthSeeded", "true");
    },
    { origin: new URL(baseURL).origin, session }
  );
}
