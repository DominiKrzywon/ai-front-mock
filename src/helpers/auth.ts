import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import type { APIRequestContext } from "@playwright/test";
import type { AuthSession, SignInResponse } from "@typings/authSession";
import type { Credentials } from "@typings/credentials";
import type { UserRole } from "../enums/userRole";
import { apiEndpoints } from "./apiEndpoints.ts";

const sessionHeader = "x-client-session-id";
const authDirectory = "playwright/.auth";

export function authStatePath(role: UserRole): string {
  return `${authDirectory}/${role}.json`;
}

export async function saveAuthState(session: AuthSession, baseURL: string, role: UserRole): Promise<void> {
  const origin = new URL(baseURL).origin;
  const localStorage = Object.entries(session).map(([name, value]) => ({ name, value }));
  const state = { cookies: [], origins: [{ origin, localStorage }] };

  await mkdir(authDirectory, { recursive: true });
  await writeFile(authStatePath(role), JSON.stringify(state), { mode: 0o600 });
}

export async function signInViaApi(request: APIRequestContext, credentials: Credentials): Promise<AuthSession> {
  const path = apiEndpoints.signIn;
  const apiURL = process.env.API_URL;
  const clientSessionId = randomUUID();
  const response = await request.post(apiURL ? new URL(path, apiURL).href : path, {
    headers: { [sessionHeader]: clientSessionId },
    data: { username: credentials.username, password: credentials.password },
  });
  if (!response.ok()) throw new Error(`API login failed with HTTP ${response.status()}.`);

  const { token, refreshToken, mfaRequired }: SignInResponse = await response.json();
  if (mfaRequired) throw new Error("API login requires an MFA challenge.");
  if (!token || !refreshToken) throw new Error("API login did not return both tokens.");

  return { token, refreshToken, clientSessionId: response.headers()[sessionHeader] || clientSessionId };
}
