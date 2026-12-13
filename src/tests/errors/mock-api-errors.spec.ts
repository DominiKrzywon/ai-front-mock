import { test } from "@fixtures/checkoutFixture";
import { apiEndpoints } from "@helpers/apiEndpoints";
import { isOrderSubmission } from "@helpers/apiRequests";
import { generateProduct } from "@helpers/productsGenerator";
import { waitForApiResponse } from "@helpers/waitForApiResponse";
import { mockCart } from "@mock/cartMock";
import { mockOrderError, mockOrderNetworkError } from "@mock/checkoutMock";
import type { Page } from "@playwright/test";
import { expect } from "@playwright/test";
import { CheckoutField } from "../../enums/checkoutField";

function countFailedProductSearches(page: Page) {
  let count = 0;
  page.on("requestfailed", (request) => {
    if (request.method() === "GET" && new URL(request.url()).pathname === apiEndpoints.productsSearch) count += 1;
  });
  return () => count;
}

test.describe("API error mocks", { tag: "@errors" }, () => {
  test("the catalog shows an error when product search returns 404", async ({ page, productsPage }) => {
    // Arrange
    const expectedError = "Error loading products";
    await productsPage.mockSearchError(404);

    // Act
    const response = await waitForApiResponse(page, "GET", apiEndpoints.productsSearch, () => productsPage.goto());

    // Assert
    expect(response.status()).toBe(404);
    await expect(productsPage.loadError(expectedError)).toBeVisible();
    await expect(productsPage.retryButton).toBeVisible();
  });

  test("the dashboard redirects to sign-in when the current user request returns 401", async ({
    page,
    dashboardPage,
    loginPage,
  }) => {
    // Arrange
    await dashboardPage.mockCurrentUserUnauthorized();

    // Act
    const response = await waitForApiResponse(page, "GET", apiEndpoints.currentUser, () => dashboardPage.goto());

    // Assert
    expect(response.status()).toBe(401);
    await expect(page).toHaveURL("/login");
    await expect(loginPage.form).toBeVisible();
  });

  test("the catalog shows an error when product search keeps returning 500", async ({ page, productsPage }) => {
    // Arrange
    const expectedError = "Error loading products";
    await productsPage.mockSearchError(500);

    // Act
    const response = await waitForApiResponse(page, "GET", apiEndpoints.productsSearch, () => productsPage.goto());

    // Assert
    expect(response.status()).toBe(500);
    await expect(productsPage.loadError(expectedError)).toBeVisible({ timeout: 20_000 });
    await expect(productsPage.retryButton).toBeVisible();
  });

  test("the catalog shows an error when the product search connection stays down", async ({ page, productsPage }) => {
    // Arrange
    const expectedError = "Error loading products";
    const expectedSearchStatus = "Search unavailable";
    await productsPage.mockSearchNetworkError();
    const failedSearches = countFailedProductSearches(page);

    // Act
    await productsPage.goto();

    // Assert
    await expect(productsPage.loadError(expectedError)).toBeVisible({ timeout: 20_000 });
    await expect(productsPage.searchStatus(expectedSearchStatus)).toBeVisible();
    await expect(productsPage.retryButton).toBeVisible();
    await expect(productsPage.productNames).toHaveCount(0);
    expect(failedSearches()).toBe(4);
  });

  test("the catalog recovers on the third product search attempt", async ({ page, productsPage }) => {
    // Arrange
    const expectedProductName = "Ninja Foodi 9-in-1";
    const expectedCountSummary = "8 products match";
    const hiddenError = "Error loading products";
    await productsPage.mockSearchNetworkErrorThenSuccess();
    const failedSearches = countFailedProductSearches(page);

    // Act
    const response = await waitForApiResponse(page, "GET", apiEndpoints.productsSearch, () => productsPage.goto());

    // Assert
    expect(failedSearches()).toBe(2);
    expect(response.status()).toBe(200);
    await expect(productsPage.productNames).toHaveCount(8);
    await expect(productsPage.productByName(expectedProductName)).toBeVisible();
    await expect(productsPage.countSummary).toContainText(expectedCountSummary);
    await expect(productsPage.loadError(hiddenError)).toBeHidden();
    await expect(productsPage.retryButton).toBeHidden();
  });
});

test.describe("Sign-in", { tag: "@errors" }, () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test("the login form shows an error when sign-in returns 401", async ({ page, loginPage }) => {
    // Arrange
    const expectedError = "Invalid username/password";
    await loginPage.mockSignInUnauthorized();
    await loginPage.goto();

    // Act
    const response = await waitForApiResponse(page, "POST", apiEndpoints.signIn, () =>
      loginPage.login("mock-user", "mock-password")
    );

    // Assert
    expect(response.status()).toBe(401);
    await expect(loginPage.signInError).toHaveText(expectedError);
    await expect(page).toHaveURL("/login");
  });
});

test.describe("Product details", { tag: "@errors" }, () => {
  test.use({ serviceWorkers: "block" });

  const productId = 8;

  test("product details show the not-found state when the product request returns 404", async ({
    page,
    productDetailsPage,
  }) => {
    // Arrange
    const expectedHeading = "Product not found";
    const expectedMessage = "This product does not exist or may have been removed.";
    await productDetailsPage.mockProductNotFound(productId);
    const productPath = apiEndpoints.productDetails(productId);

    // Act
    const response = await waitForApiResponse(page, "GET", productPath, () =>
      productDetailsPage.gotoProduct(productId)
    );

    // Assert
    expect(response.status()).toBe(404);
    await expect(productDetailsPage.notFoundHeading).toBeVisible();
    await expect(productDetailsPage.notFoundHeading).toHaveText(expectedHeading);
    await expect(productDetailsPage.notFoundMessage(expectedMessage)).toBeVisible();
    await expect(productDetailsPage.backToProductsLink).toBeVisible();
    await expect(productDetailsPage.backToProductsLink).toHaveAttribute("href", "/products");
    await expect(productDetailsPage.retryButton).toBeHidden();
  });

  test("adding an in-stock product shows an error when the cart request returns 500", async ({
    page,
    productDetailsPage,
  }) => {
    // Arrange
    const expectedError = "Failed to update cart. Please try again.";
    const product = generateProduct(productId, { stockQuantity: 5 });

    await mockCart(page, [product]);
    await productDetailsPage.mockProduct(product);
    await productDetailsPage.mockAddToCartError();
    await productDetailsPage.gotoProduct(product.id);

    // Act
    const response = await waitForApiResponse(page, "POST", apiEndpoints.cartItems, () =>
      productDetailsPage.addToCartButton.click()
    );

    // Assert
    expect(response.status()).toBe(500);
    await expect(productDetailsPage.cartErrorToast).toBeVisible();
    await expect(productDetailsPage.cartErrorToast).toHaveText(expectedError);
    await expect(productDetailsPage.title).toHaveText(product.name);
  });
});

test.describe("Checkout", { tag: "@errors" }, () => {
  test.use({ serviceWorkers: "block" });

  test("checkout displays an address validation error returned by the API", async ({
    page,
    checkoutPage,
    prepareCheckout,
  }) => {
    // Arrange
    const expectedError = "ZIP code is invalid";
    const { address, cart, orderAttempts } = await prepareCheckout();
    const originalCart = cart.snapshot();
    await mockOrderError(page, 400, { zipCode: expectedError });
    await checkoutPage.goto();
    await checkoutPage.fillAddress(address);

    // Act
    const response = await waitForApiResponse(page, "POST", apiEndpoints.orders, () =>
      checkoutPage.submitButton.click()
    );

    // Assert
    expect(response.status()).toBe(400);
    await expect(checkoutPage.fieldError(CheckoutField.ZIP_CODE)).toHaveText(expectedError);
    await expect(checkoutPage.field(CheckoutField.ZIP_CODE)).toBeEditable();
    await expect(page).toHaveURL("/checkout");
    expect(cart.snapshot()).toEqual(originalCart);
    expect(orderAttempts()).toBe(1);
  });

  test("a stock conflict tells the shopper to review the preserved cart", async ({
    page,
    cartPage,
    checkoutPage,
    prepareCheckout,
  }) => {
    // Arrange
    const expectedError =
      "Some items are no longer available in the requested quantity. Your cart was preserved; review it before trying again.";
    const expectedQuantity = "2";
    const expectedTotal = "$49.00";
    const { address, product, orderAttempts } = await prepareCheckout();
    await mockOrderError(page, 409, { message: "Insufficient stock for this product" });
    await checkoutPage.goto();
    await checkoutPage.fillAddress(address);

    // Act
    const response = await waitForApiResponse(page, "POST", apiEndpoints.orders, () =>
      checkoutPage.submitButton.click()
    );

    // Assert
    expect(response.status()).toBe(409);
    await expect(checkoutPage.availabilityError).toHaveText(expectedError);
    await expect(page).toHaveURL("/checkout");
    await checkoutPage.backToCartLink.click();
    await expect(page).toHaveURL("/cart");
    await expect(cartPage.itemQuantity(product.id)).toHaveText(expectedQuantity);
    await expect(cartPage.summaryTotalPrice).toHaveText(expectedTotal);
    expect(orderAttempts()).toBe(1);
  });

  test("checkout preserves the cart when the inventory service is unavailable", async ({
    page,
    checkoutPage,
    prepareCheckout,
  }) => {
    // Arrange
    const expectedError = "Inventory service unavailable";
    const expectedButton = "Place Order";
    const { address, cart, orderAttempts } = await prepareCheckout();
    const originalCart = cart.snapshot();
    await mockOrderError(page, 503, { message: expectedError });
    await checkoutPage.goto();
    await checkoutPage.fillAddress(address);

    // Act
    const response = await waitForApiResponse(page, "POST", apiEndpoints.orders, () =>
      checkoutPage.submitButton.click()
    );

    // Assert
    expect(response.status()).toBe(503);
    await expect(checkoutPage.submitError).toHaveText(expectedError);
    await expect(checkoutPage.submitButton).toHaveText(expectedButton);
    await expect(checkoutPage.submitButton).toBeEnabled();
    await expect(page).toHaveURL("/checkout");
    expect(cart.snapshot()).toEqual(originalCart);
    expect(orderAttempts()).toBe(1);
  });

  test("checkout preserves the cart when the order request fails to connect", async ({
    page,
    checkoutPage,
    prepareCheckout,
  }) => {
    // Arrange
    const expectedError = "Failed to create order. Please try again.";
    const expectedButton = "Place Order";
    const { address, cart, orderAttempts } = await prepareCheckout();
    const originalCart = cart.snapshot();
    await mockOrderNetworkError(page);
    await checkoutPage.goto();
    await checkoutPage.fillAddress(address);

    // Act
    await Promise.all([
      page.waitForEvent("requestfailed", {
        predicate: isOrderSubmission,
      }),
      checkoutPage.submitButton.click(),
    ]);

    // Assert
    await expect(checkoutPage.submitError).toHaveText(expectedError);
    await expect(checkoutPage.submitButton).toHaveText(expectedButton);
    await expect(checkoutPage.submitButton).toBeEnabled();
    await expect(page).toHaveURL("/checkout");
    expect(cart.snapshot()).toEqual(originalCart);
    expect(orderAttempts()).toBe(1);
  });
});
