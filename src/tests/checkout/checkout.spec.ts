import { test } from "@fixtures/checkoutFixture";
import { apiEndpoints, apiRoute } from "@helpers/apiEndpoints";
import { waitForApiResponse } from "@helpers/waitForApiResponse";
import { expect } from "@playwright/test";
import { CheckoutField } from "../../enums/checkoutField";

test.describe("Checkout", { tag: "@checkout" }, () => {
  test.use({ serviceWorkers: "block" });

  test("submitting a valid address creates an order and opens payment", async ({
    page,
    checkoutPage,
    paymentPage,
    cartPage,
    prepareCheckout,
  }) => {
    // Arrange
    const expectedTotal = "$49.00";
    const expectedVat = "$9.16";
    const expectedTaxLabel = "Includes VAT 23% (PL)";
    const expectedEmptyMessage = "Your cart is empty";
    const { address, product, orderId, orderAttempts, createOrder } = await prepareCheckout();
    const expectedPaymentTitle = `Pay for order #${orderId}`;
    await checkoutPage.mockOrderSuccess(createOrder);
    await checkoutPage.goto();

    // Act
    await checkoutPage.fillAddress(address);
    await expect(checkoutPage.taxLabel).toHaveText(expectedTaxLabel);
    await expect(checkoutPage.taxAmount).toHaveText(expectedVat);
    await expect(checkoutPage.summaryCount).toHaveText("2");
    await expect(checkoutPage.summaryTotal).toHaveText(expectedTotal);
    await expect(checkoutPage.itemTotal(product.id)).toHaveText(expectedTotal);
    const response = await waitForApiResponse(page, "POST", apiEndpoints.orders, () =>
      checkoutPage.submitButton.click()
    );

    // Assert
    expect(response.status()).toBe(201);
    expect(response.request().postDataJSON()).toEqual(address);
    expect(await response.request().headerValue("Idempotency-Key")).toMatch(/^[a-zA-Z0-9_-]{8,64}$/);
    await expect(page).toHaveURL(`/orders/${orderId}/pay`);
    await expect(paymentPage.title).toHaveText(expectedPaymentTitle);
    await expect(paymentPage.amountDue).toHaveText(expectedTotal);
    await cartPage.goto();
    await expect(cartPage.emptyCart).toContainText(expectedEmptyMessage);
    expect(orderAttempts()).toBe(1);
  });

  test("an empty address shows required field errors", async ({ checkoutPage, prepareCheckout }) => {
    // Arrange
    const expectedErrors = {
      [CheckoutField.STREET]: "Street address is required",
      [CheckoutField.CITY]: "City is required",
      [CheckoutField.STATE]: "State is required",
      [CheckoutField.ZIP_CODE]: "ZIP code is required",
      [CheckoutField.COUNTRY]: "Country is required",
    };
    const { orderAttempts } = await prepareCheckout();
    await checkoutPage.goto();

    // Act
    await checkoutPage.submitButton.click();

    // Assert
    for (const field of Object.values(CheckoutField)) {
      await expect(checkoutPage.fieldError(field)).toHaveText(expectedErrors[field]);
    }
    expect(orderAttempts()).toBe(0);
  });

  test("an invalid postal code prevents submission", async ({ checkoutPage, prepareCheckout }) => {
    // Arrange
    const expectedError = "Invalid postal/zip code format";
    const { address, orderAttempts } = await prepareCheckout();
    await checkoutPage.goto();

    // Act
    await checkoutPage.fillAddress({ ...address, zipCode: "abc" });
    await checkoutPage.submitButton.click();

    // Assert
    await expect(checkoutPage.fieldError(CheckoutField.ZIP_CODE)).toHaveText(expectedError);
    expect(orderAttempts()).toBe(0);
  });

  test("checkout shows a loading indicator while the session is checked", async ({ checkoutPage, prepareCheckout }) => {
    // Arrange
    const expectedTitle = "Checkout";
    const currentUser = Promise.withResolvers<void>();
    await prepareCheckout({ beforeCurrentUser: () => currentUser.promise });

    // Act and assert
    try {
      await checkoutPage.goto();
      await expect(checkoutPage.loading).toBeVisible();
    } finally {
      currentUser.resolve();
    }
    await expect(checkoutPage.title).toHaveText(expectedTitle);
    await expect(checkoutPage.loading).toBeHidden();
  });

  test("checkout disables submission while the order request is pending", async ({
    page,
    checkoutPage,
    paymentPage,
    prepareCheckout,
  }) => {
    // Arrange
    const expectedPendingText = "Processing...";
    const orderResponse = Promise.withResolvers<void>();
    const { address, orderId, orderAttempts, createOrder } = await prepareCheckout();
    const expectedPaymentTitle = `Pay for order #${orderId}`;
    await checkoutPage.mockOrderSuccess(async (shippingAddress) => {
      await orderResponse.promise;
      return createOrder(shippingAddress);
    });
    await checkoutPage.goto();
    await checkoutPage.fillAddress(address);

    // Act and assert
    try {
      await Promise.all([
        page.waitForRequest(
          (request) => request.method() === "POST" && request.url() === apiRoute(apiEndpoints.orders)
        ),
        checkoutPage.submitButton.click(),
      ]);
      await expect(checkoutPage.submitButton).toHaveText(expectedPendingText);
      await expect(checkoutPage.submitButton).toBeDisabled();
    } finally {
      orderResponse.resolve();
    }
    await expect(paymentPage.title).toHaveText(expectedPaymentTitle);
    expect(orderAttempts()).toBe(1);
  });

  test("an empty cart redirects checkout to the cart page", async ({
    page,
    checkoutPage,
    cartPage,
    prepareCheckout,
  }) => {
    // Arrange
    const expectedEmptyMessage = "Your cart is empty";
    const { orderAttempts } = await prepareCheckout({ empty: true });

    // Act
    await checkoutPage.goto();

    // Assert
    await expect(page).toHaveURL("/cart");
    await expect(cartPage.emptyCart).toContainText(expectedEmptyMessage);
    expect(orderAttempts()).toBe(0);
  });
});
