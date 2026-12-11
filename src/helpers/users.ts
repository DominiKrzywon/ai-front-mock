import type { Credentials } from "@typings/credentials";

function requiredEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Set ${name} to log in as the demo user.`);
  }
  return value;
}

export const demoClientUser: Credentials = {
  get username() {
    return requiredEnv("DEMO_USER_CLIENT_USERNAME");
  },
  get password() {
    return requiredEnv("DEMO_USER_CLIENT_PASSWORD");
  },
};

export const demoAdminUser: Credentials = {
  get username() {
    return requiredEnv("DEMO_USER_ADMIN_USERNAME");
  },
  get password() {
    return requiredEnv("DEMO_USER_ADMIN_PASSWORD");
  },
};
