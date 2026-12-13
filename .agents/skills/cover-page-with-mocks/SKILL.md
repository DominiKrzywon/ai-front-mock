---

name: cover-page-with-mocks
description: Plan or implement mock-driven Playwright integration tests for a page. Use when a page needs coverage based on its observed UI, network traffic, and API contracts.
---

# Cover a page with mocks

1. Read the repository instructions, matching specs, Page Objects, fixtures, and shared mocks. Follow the [API login skill](../api-login/SKILL.md) for client sessions and the [admin login skill](../api-login-admin/SKILL.md) when the page requires that role. Use the repository's current fixture implementation when skill examples differ.
2. Explore the page in an isolated Playwright MCP context with service workers blocked. Before navigation, install a context route that aborts unexpected browser mutations. Fulfill intended writes with page routes registered before the triggering action. Sign in through the API outside the browser route guard and keep authentication data out of output.
3. For each requested scenario, record the UI result, request method and path, request and response shape, and relevant OpenAPI contract. Follow redirects to identify the reads that make the destination render. For HTTP and transport failures follow the [mock API errors skill](../mock-api-errors/SKILL.md). Distinguish observed behavior from API documentation and assumptions.
4. Reuse shared stateful mocks. For cart-backed pages, call `mockCart(page, products, initialItems)` from `@mock/cartMock`, derive dependent responses from its snapshot, and clear the mock state at the successful mutation. Keep new routes in `src/mock/`, UI actions in Page Objects, shared scenario data in `src/data/`, assertions in specs, and endpoint paths in the API helper. Reuse the fixture's request guard and install it only once per protected test.
5. Plan the test matrix, exact file changes, tags, scripts, and verification. For plan-only requests, stop before editing. When implementing, use request or response events and a releasable promise for pending requests. Verify with the targeted projects, static checks, and the full suite. Check test discovery across all shards when adding a project or tag.
