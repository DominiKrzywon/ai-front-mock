---

name: mock-api-errors
description: Use when adding or exploring Playwright scenarios for mocked HTTP errors, network failures, and retry recovery in the Awesome Testing app.
---

# Mock API errors

1. Use Playwright MCP to confirm which request the browser sends, what the app displays after the failure, and how many times it retries. Use the [API login skill](../api-login/SKILL.md) for a signed-in starting state.
2. Keep endpoint paths in `src/helpers/apiEndpoints.ts` and use `apiRoute()` to match browser URLs. Put new routes and error payloads in the relevant module under `src/mock/`. Reuse existing Page Object mocks for earlier lessons. Match the request method and register the route before the triggering navigation or action.
3. Keep each scenario separate in `src/tests/errors/mock-api-errors.spec.ts`. Keep admin conflicts that verify how a feature preserves its state in the corresponding `@admin` spec. For HTTP errors, start waiting for the matching response before triggering the request, then assert the HTTP status and the visible outcome. For network failures, use `route.abort()`, observe matching `requestfailed` events, and wait for the UI. Aborted requests have no response for `waitForApiResponse` to capture.

The catalog requests the first page of product search with `page=0&size=12`. It shows “Error loading products” and a Retry button for 404, 500, and a dropped connection. A persistent HTTP 500 or network failure triggers three automatic retries after the initial request. Keep the mock active through all four attempts and use a longer assertion timeout for the error alert.

To test recovery on the third attempt, call `mockSearchNetworkErrorThenSuccess()` before navigation. The same route handler aborts the first two requests and fulfills the third with `products.json`. Assert that two requests failed and that the successful response renders the fixture in the catalog.

For a 401 from the current-user endpoint, start with the default signed-in storage state and mock the browser's current-user request on dashboard navigation. Expect a redirect to `/login` and a visible sign-in form.

For a 401 from sign-in, use `test.use({ storageState: { cookies: [], origins: [] } })`. Mock the browser's POST, submit fake credentials, and check that the error toast appears and the page stays on `/login`.
