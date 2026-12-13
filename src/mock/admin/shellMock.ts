import { apiEndpoints, apiRoute } from "@helpers/apiEndpoints";

export function adminShellResponses(): Record<string, unknown> {
  const username = "mock-admin";
  return {
    [apiRoute(apiEndpoints.currentUser)]: {
      id: 1,
      username,
      email: "admin@example.test",
      roles: ["ROLE_ADMIN"],
      firstName: "Mock",
      lastName: "Admin",
    },
    [apiRoute(apiEndpoints.cart)]: { username, items: [], totalItems: 0, totalPrice: 0 },
    [apiRoute(apiEndpoints.currencies)]: [
      { code: "USD", name: "US Dollar", symbol: "$", rateToUsd: 1, updatedAt: "2026-01-02T03:04:05Z" },
    ],
  };
}
