---

name: mock-api-errors
description: Use when adding or exploring Playwright scenarios for HTTP error responses mocked in the Awesome Testing app.
---

# Mock API errors

1. Use Playwright MCP to confirm which request the browser sends and what the app displays when the route returns the error. Use the [API login skill](../api-login/SKILL.md) for a signed-in starting state.
2. Keep endpoint paths in `src/helpers/apiEndpoints.ts` and use `apiRoute()` to match browser URLs. Put `page.route()` and the error payload in the relevant page object. Match the request method and register the route before the triggering navigation or action.
3. Keep each scenario separate in `src/tests/mock-api-errors.spec.ts`. Start waiting for the matching response before triggering the request. Assert the HTTP status and the visible outcome.

The catalog requests the first page of product search with `page=0&size=12`. It shows “Error loading products” and a Retry button for both 404 and 500. Keep the 500 mock active for automatic retries and wait for the error alert with a longer assertion timeout.

For a 401 from the current-user endpoint, start with the automatic signed-in fixture and mock the browser's current-user request on dashboard navigation. Expect a redirect to `/login` and a visible sign-in form.

For a 401 from sign-in, set `skipAutoLogin: true` for the sign-in tests. Mock the browser's POST, submit fake credentials, and check that the error toast appears and the page stays on `/login`.
