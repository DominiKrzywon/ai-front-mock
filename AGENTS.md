# AGENTS.md

## Code language

Use English for identifiers, comments, test descriptions, and repository documentation.

## Environment and dependencies

- **Node.js 26.14.0 and npm 11.21.3** are specified in `.nvmrc` and `package.json`. Run `npm ci` to install dependencies from `package-lock.json`.
- **Playwright Test (`@playwright/test`)** runs browser tests in Chromium. `playwright.config.ts` defines the `mockingTests` project and HTML reporter. The lockfile determines which version `npm ci` installs.
- **TypeScript (`typescript`, `@types/node`)** provides strict type checking. The project uses ESM. Compiler settings and import aliases are defined in `tsconfig.json`.
- **Faker (`@faker-js/faker`)** generates product data in `src/helpers/productsGenerator.ts`. A new product uses the same ISO timestamp for `createdAt` and `updatedAt`.
- **dotenv** is available for environment configuration. `config/.env.local.dist` lists `BASE_URL` and `API_URL`. The Playwright configuration does not yet load these variables. Store local values in `config/.env.local`, which Git ignores.
- **Biome (`@biomejs/biome`)** handles linting, formatting, and import organization. Its settings are in `biome.json`.
- **Husky and lint-staged** run the pre-commit checks. The hook formats staged files, runs Playwright tests, and checks TypeScript types.

## Project structure

- `src/tests/` contains Playwright specs in `*.spec.ts` files.
- `src/helpers/` contains helpers, including the product generator.
- `src/types/` and `src/enums/` define product types and categories.

## Commands

| Command                           | Purpose                                           |
| --------------------------------- | ------------------------------------------------- |
| `npm ci`                          | Install dependencies from the lockfile            |
| `npx playwright install chromium` | Install Chromium for local tests                  |
| `npm run check`                   | Check lint and formatting without modifying files |
| `npm run format`                  | Apply formatting changes                          |
| `npm run typecheck`               | Check TypeScript types without emitting files     |
| `npm test`                        | Run Playwright tests                              |
| `npm run test:ui`                 | Open Playwright in interactive mode               |
| `npm run test:report`             | Open the HTML report                              |

GitHub Actions runs Biome and TypeScript checks before running the Chromium tests. The workflow is defined in `.github/workflows/playwright.yml`.
