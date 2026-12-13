---

name: api-login
description: Use for new or updated Playwright tests that need a signed-in user, for adding test credentials or fixtures for another user role, and for live Playwright MCP checks that require authentication. Use the UI login form only when the form itself is under test.
---

# API login

For login as `DEMO_USER_ADMIN`, use the [Admin API login skill](../api-login-admin/SKILL.md).

For a mocked 401 on the current-user endpoint, keep the default storage state so the browser starts signed in. Follow the [Mock API errors skill](../mock-api-errors/SKILL.md) for the route and assertions.

## Playwright tests

1. Import `test` from `@fixtures/loginFixture` and `expect` from `@playwright/test`. Global setup signs in through `signInViaApi` and saves a storage state for each role. The fixture loads the client state by default.
2. For another role, add its credentials with lazy environment getters in `src/helpers/users.ts` and list the variable names in `config/.env.local.dist`. Keep credentials in the ignored `config/.env.local`. Register the role in `src/globalSetup.ts` and select it through the fixture's `role` option.
3. Use `test.use({ storageState: { cookies: [], origins: [] } })` to start signed out. Navigate with the relevant page object's `goto()`.

## Live checks with Playwright MCP

When a live check needs authentication, open the app origin so its `localStorage` is available. Sign in through the API and use the login form only when the form itself is the subject of the check.

1. POST the configured user's `{ username, password }` to `/api/v1/users/signin`, resolving it against `API_URL` when set and otherwise against the app origin. Send a generated UUID in the `x-client-session-id` header, matching `signInViaApi`. Use a context-bound API client when available, such as `page.context().request` in `browser_run_code`.
2. Require a successful HTTP response with `token` and `refreshToken`. Stop if `mfaRequired` is true. Use the returned `x-client-session-id` header when present and otherwise use the generated UUID.
3. On the app origin, use `browser_evaluate` or `page.evaluate` within `browser_run_code` to set the returned values in `localStorage` under `token` and `refreshToken`, and set `clientSessionId` to the session ID. Reload the page before checking the signed-in state or navigating to the target. Keep credentials and session values out of logs and output.
