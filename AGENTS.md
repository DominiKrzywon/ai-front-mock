# AGENTS.md

## Implementation style

Keep implementations short and easy to understand at a glance. Prefer straightforward code with clear names and simple control flow.

## Code language

Use English for identifiers, comments, test descriptions, and repository documentation.

## Environment and dependencies

- **Node.js 26.14.0 and npm 11.21.3** are specified in `.nvmrc` and `package.json`. Run `npm ci` to install dependencies from `package-lock.json`.
- **Playwright Test (`@playwright/test`)** runs browser tests in Chromium. `playwright.config.ts` defines the tagged `login`, `register`, `products`, `cart`, `checkout`, `admin`, and `errors` projects (two workers, run individually with `npm run test:<project>`) and selects the blob reporter on CI and the HTML reporter locally. The lockfile determines which version `npm ci` installs.
- **TypeScript (`typescript`, `@types/node`)** provides strict type checking. The project uses ESM. Compiler settings and import aliases are defined in `tsconfig.json`.
- **Faker (`@faker-js/faker`)** generates product data in `src/helpers/productsGenerator.ts`. A new product uses the same ISO timestamp for `createdAt` and `updatedAt`.
- **dotenv** loads `config/.env.local` from the Playwright configuration. Use `config/.env.local.dist` as a template for `BASE_URL`, `API_URL`, `DEMO_USER_CLIENT_USERNAME`, `DEMO_USER_CLIENT_PASSWORD`, `DEMO_USER_ADMIN_USERNAME`, and `DEMO_USER_ADMIN_PASSWORD`. Store local values in the Git-ignored `config/.env.local`.
- **Biome (`@biomejs/biome`)** handles linting, formatting, and import organization. Its settings are in `biome.json`.
- **Husky and lint-staged** run the pre-commit checks. The hook formats staged files, runs Playwright tests, and checks TypeScript types.

## Project structure

- `src/tests/` contains Playwright specs in `*.spec.ts` files grouped by category in `login/`, `register/`, `products/`, `cart/`, `checkout/`, `admin/`, and `errors/`.
- `src/pages/` contains page objects with locators, navigation, and UI actions. Admin pages live in `src/pages/admin/`.
- `src/mock/` contains API mocks and the shared request guard. Keep mutable state local to each test.
- `src/data/` contains reusable inventory and admin order data.
- `src/fixtures/` contains reusable Playwright fixtures for page objects and login.
- `src/helpers/` contains shared data helpers, including the product generator and demo user credentials.
- `src/types/` contains shared types. Import them with `import type` through the `@typings/*` alias. Product categories live in `src/enums/`.

## Playwright test conventions

- Avoid unnecessary conditionals in tests and test helpers. Prefer one explicit path per scenario.
- Structure each test using Arrange, Act, and Assert (AAA). Declare expected UI text at the top of Arrange, then use those values in Assert.
- Prefer `getByTestId()` for page object locators when a test ID is available. Group related controls under `buttons` and `links` when it improves readability.
- Group page object fixtures under the `Pages` type. Each fixture creates its page object from Playwright's `page` and passes it to `use()`.
- Navigate directly with a page object's `goto()` when navigation through the UI is outside the behavior under test. `ProductsPage.goto()` opens `/products` relative to the configured `baseURL`.
- Generate mock data in the spec so each test can edit it after initialization. The products spec starts with `const mockedProducts: Product[] = generateProducts(8)`.
- Put new routes and response payloads in the relevant `@mock/*` module. Register mocks before the triggering action. Earlier lessons retain their page-specific mocks. For the catalog, call `await productsPage.mockSearch(mockedProducts)` before `await productsPage.goto()`. The mock handles `GET /api/v1/products/search?page=0&size=12` and uses `API_URL` when configured. Otherwise, it matches the configured `BASE_URL` origin.
- Keep assertions in the spec and locators in the page object. The products spec checks the visible `title`, the result count, and each product's visibility in a `for...of` loop. `productByName(name)` uses `getByTestId("product-name")` with `.filter({ hasText: name })`.
- Use the [mock-api-errors skill](.agents/skills/mock-api-errors/SKILL.md) for mocked HTTP errors. Keep their endpoint paths in `src/helpers/apiEndpoints.ts`. Add a separate test for each error in `src/tests/errors/mock-api-errors.spec.ts`. Keep admin conflicts that verify how a feature preserves its state in the corresponding `@admin` spec.
- Use the [cover-page-with-mocks skill](.agents/skills/cover-page-with-mocks/SKILL.md) to plan or implement mock-driven coverage for a page. Checkout uses `mockCart(page, products, initialItems)` from `@mock/cartMock` and generates orders from the mock cart snapshot with `generateOrder`.

## Fixtures

Import `test` from `@fixtures/loginFixture` and `expect` from `@playwright/test`. Global setup refreshes `playwright/.auth/client.json` and `playwright/.auth/admin.json` through the API before each run. Tests load the client state by default. Use `test.use({ role: UserRole.ADMIN })` for admin tests or `test.use({ storageState: { cookies: [], origins: [] } })` to start signed out. Use the [api-login skill](.agents/skills/api-login/SKILL.md) when adding authenticated tests or roles or signing in through Playwright MCP.

Use the [api-login-admin skill](.agents/skills/api-login-admin/SKILL.md) when an administrative scenario, a user role change, or a Playwright MCP session requires the demo administrator account.

Import `test` from `@fixtures/adminFixture` for the `@admin` integration specs. It loads the admin storage state, blocks service workers, mocks the shared shell reads, and rejects unexpected API requests and browser mutations. Register the relevant `@mock/admin/*` mocks before navigation.

Install `guardRequests` once per protected test in its fixture. Admin and registration use automatic fixtures. Checkout installs the guard when Playwright initializes `prepareCheckout`, outside the scenario callback. Other tests importing the same fixture keep their existing network behavior.

## Commands

Review the project hooks in Codex under Settings > Hooks. The Stop hook runs `npm run typecheck` followed by `npm run check`. The PreToolUse hook checks shell commands and blocks `git push --force` and `git push -f`. It allows `--force-with-lease` and `--force-if-includes`.

| Command                           | Purpose                                           |
| --------------------------------- | ------------------------------------------------- |
| `npm ci`                          | Install dependencies from the lockfile            |
| `npx playwright install chromium` | Install Chromium for local tests                  |
| `npm run check`                   | Check lint and formatting and apply Biome fixes   |
| `npm run check:ci`                | Check lint and formatting without modifying files |
| `npm run format`                  | Apply formatting changes                          |
| `npm run typecheck`               | Check TypeScript types without emitting files     |
| `npm test`                        | Run Playwright tests                              |
| `npm run test:checkout`           | Run the checkout project                          |
| `npm run test:admin`              | Run the admin integration project                 |
| `npm run test:ui`                 | Open Playwright in interactive mode               |
| `npm run test:report`             | Open the HTML report                              |

The manual GitHub Actions workflow in `.github/workflows/playwright.yml` runs Biome and TypeScript checks, splits the tests across four runners (one shard per runner), and merges their blob reports into one HTML report. Each runner creates its own authentication files. To run one shard locally, use `npm test -- --shard=1/4`, replacing 1 with the desired shard number (1 through 4). Run them sequentially in a shared checkout because they use the same output paths.
