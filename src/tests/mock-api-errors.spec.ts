import { test } from "@fixtures/loginFixture";
import { apiEndpoints } from "@helpers/apiEndpoints";
import { generateProduct } from "@helpers/productsGenerator";
import { expect, type Page } from "@playwright/test";

test.use({ recordNetwork: false });

function waitForApiResponse(page: Page, method: "GET" | "POST", path: string) {
  return page.waitForResponse(
    (response) => response.request().method() === method && new URL(response.url()).pathname === path
  );
}

test("the catalog shows an error when product search returns 404", async ({ page, productsPage }) => {
  await productsPage.mockSearchError(404);
  const [response] = await Promise.all([
    waitForApiResponse(page, "GET", apiEndpoints.productsSearch),
    productsPage.goto(),
  ]);

  expect(response.status()).toBe(404);
  await expect(productsPage.loadError).toBeVisible();
  await expect(productsPage.retryButton).toBeVisible();
});

test("the dashboard redirects to sign-in when the current user request returns 401", async ({
  page,
  dashboardPage,
  loginPage,
}) => {
  await dashboardPage.mockCurrentUserUnauthorized();
  const [response] = await Promise.all([
    waitForApiResponse(page, "GET", apiEndpoints.currentUser),
    dashboardPage.goto(),
  ]);

  expect(response.status()).toBe(401);
  await expect(page).toHaveURL("/login");
  await expect(loginPage.form).toBeVisible();
});

test("the catalog shows an error when product search keeps returning 500", async ({ page, productsPage }) => {
  await productsPage.mockSearchError(500);
  const [response] = await Promise.all([
    waitForApiResponse(page, "GET", apiEndpoints.productsSearch),
    productsPage.goto(),
  ]);

  expect(response.status()).toBe(500);
  await expect(productsPage.loadError).toBeVisible({ timeout: 20_000 });
  await expect(productsPage.retryButton).toBeVisible();
});

test.describe("Sign-in", () => {
  test.use({ skipAutoLogin: true });

  test("the login form shows an error when sign-in returns 401", async ({ page, loginPage }) => {
    await loginPage.mockSignInUnauthorized();
    await loginPage.goto();

    const [response] = await Promise.all([
      waitForApiResponse(page, "POST", apiEndpoints.signIn),
      loginPage.login("mock-user", "mock-password"),
    ]);

    expect(response.status()).toBe(401);
    await expect(loginPage.signInError).toHaveText("Invalid username/password");
    await expect(page).toHaveURL("/login");
  });
});

test.describe("Product details", () => {
  const productId = 8;

  test("product details show the not-found state when the product request returns 404", async ({
    page,
    productDetailsPage,
  }) => {
    await productDetailsPage.mockProductNotFound(productId);
    const [response] = await Promise.all([
      waitForApiResponse(page, "GET", apiEndpoints.productDetails(productId)),
      productDetailsPage.goto(productId),
    ]);

    expect(response.status()).toBe(404);
    await expect(productDetailsPage.notFoundHeading).toBeVisible();
    await expect(productDetailsPage.notFoundMessage).toBeVisible();
    await expect(productDetailsPage.backToProductsLink).toBeVisible();
    await expect(productDetailsPage.backToProductsLink).toHaveAttribute("href", "/products");
    await expect(productDetailsPage.retryButton).toBeHidden();
  });

  test("adding an in-stock product shows an error when the cart request returns 500", async ({
    page,
    productDetailsPage,
  }) => {
    const product = generateProduct(productId, { stockQuantity: 5 });

    await productDetailsPage.mockProduct(product);
    await productDetailsPage.mockAddToCartError();
    await productDetailsPage.goto(product.id);
    await expect(productDetailsPage.title).toHaveText(product.name);

    const [response] = await Promise.all([
      waitForApiResponse(page, "POST", apiEndpoints.cartItems),
      productDetailsPage.addToCartButton.click(),
    ]);

    expect(response.status()).toBe(500);
    await expect(productDetailsPage.cartErrorToast).toBeVisible();
    await expect(productDetailsPage.cartErrorToast).toHaveText("Failed to update cart. Please try again.");
  });

  test("a product returned with HTTP 200 and zero stock cannot be added to the cart", async ({
    page,
    productDetailsPage,
  }) => {
    const product = generateProduct(productId, { stockQuantity: 0 });

    await productDetailsPage.mockProduct(product);
    const [response] = await Promise.all([
      waitForApiResponse(page, "GET", apiEndpoints.productDetails(product.id)),
      productDetailsPage.goto(product.id),
    ]);

    expect(response.status()).toBe(200);
    await expect(productDetailsPage.outOfStockLabel).toBeVisible();
    await expect(productDetailsPage.addToCartButton).toBeVisible();
    await expect(productDetailsPage.addToCartButton).toBeDisabled();
    await expect(productDetailsPage.decreaseQuantityButton).toHaveCount(0);
    await expect(productDetailsPage.increaseQuantityButton).toHaveCount(0);
  });
});
