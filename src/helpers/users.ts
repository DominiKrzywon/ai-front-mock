import type { Credentials } from "@typings/credentials";

export const demoClientUser: Credentials = {
  username: process.env.DEMO_USER_CLIENT_USERNAME ?? "",
  password: process.env.DEMO_USER_CLIENT_PASSWORD ?? "",
};
