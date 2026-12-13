import type { Credentials } from "@typings/credentials";
import { UserRole } from "../enums/userRole";

export function requiredEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing environment variable: ${name}`);
  }
  return value;
}

export const demoClientUser: Credentials = {
  role: UserRole.CLIENT,
  get username() {
    return requiredEnv("DEMO_USER_CLIENT_USERNAME");
  },
  get password() {
    return requiredEnv("DEMO_USER_CLIENT_PASSWORD");
  },
};

export const demoAdminUser: Credentials = {
  role: UserRole.ADMIN,
  get username() {
    return requiredEnv("DEMO_USER_ADMIN_USERNAME");
  },
  get password() {
    return requiredEnv("DEMO_USER_ADMIN_PASSWORD");
  },
};
