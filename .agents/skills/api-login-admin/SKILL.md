---

name: api-login-admin
description: Sign in as DEMO_USER_ADMIN through the API. Use for administrative scenarios, when changing a user's role, and when Playwright MCP needs administrator permissions.
---

# Admin API login

Read `DEMO_USER_ADMIN_USERNAME` and `DEMO_USER_ADMIN_PASSWORD` from the process environment. The Playwright configuration and the MCP helper load defaults from the Git-ignored `config/.env.local`. Keep credentials and session tokens out of tool arguments, logs, traces, and committed files.

## Playwright tests

Use `test` from `@fixtures/adminFixture` for `@admin` integration specs. It loads the admin storage state prepared by global setup, blocks service workers, and guards API traffic. Register the page-specific mocks before navigation. In other authenticated admin tests, use `test` from `@fixtures/loginFixture` and select `test.use({ role: UserRole.ADMIN })`.

For admin scenarios with mocked HTTP errors, use the [Mock API errors skill](../mock-api-errors/SKILL.md) once the admin session is seeded.

## Playwright MCP

1. From the repository root, run `node .agents/skills/api-login-admin/scripts/create-admin-state.mjs`. It signs in through `signInViaApi` and prints the path to a temporary storage state under the Git-ignored `test-results/` directory. If sign-in fails or requires MFA, stop and report the failure without revealing secrets.
2. Load that file into a dedicated MCP browser context. With the storage capability (`--caps=storage`), call `browser_set_storage_state` with the printed path. Alternatively, start an isolated MCP session with `--isolated --storage-state=<path>`. Navigate to `BASE_URL` and verify the admin UI or another read-only indicator of the active role before starting the requested scenario.
3. Delete the temporary storage state file and its directory after import. Close the dedicated context when the admin work is done.
