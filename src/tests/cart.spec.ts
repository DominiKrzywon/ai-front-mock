import { test } from "@fixtures/loginFixture";
import { apiEndpoints } from "@helpers/apiEndpoints";
import { generateProduct } from "@helpers/productsGenerator";
import { waitForApiResponse } from "@helpers/waitForApiResponse";
import { expect } from "@playwright/test";

test.use({ recordNetwork: false });

test.describe("Cart workflows", { tag: "@cart" }, () => {
  test("an empty cart offers links back to the catalog", async ({ cartPage }) => {
    const expectedTitle = "Your Cart";
    const expectedMessage = "Your cart is empty";
    await cartPage.mockCart([]);

    await cartPage.goto();

    await expect(cartPage.title).toHaveText(expectedTitle);
    await expect(cartPage.emptyCart).toBeVisible();
    await expect(cartPage.emptyCart).toContainText(expectedMessage);
    await expect(cartPage.links.browseProducts).toHaveAttribute("href", "/products");
    await expect(cartPage.links.continueShopping).toHaveAttribute("href", "/products");
    await expect(cartPage.summary).toBeHidden();
    await expect(cartPage.cartCounter).toBeHidden();
  });

  test("the first add sends a POST and the item appears when the cart is opened", async ({
    page,
    cartPage,
    productDetailsPage,
  }) => {
    const expectedProductName = "Sony Headphones";
    const expectedCounter = "1";
    const expectedTotal = "$24.50";
    const product = generateProduct(8, { name: expectedProductName, price: 24.5, stockQuantity: 5 });
    const expectedItem = { productId: product.id, quantity: 1 };
    const expectedCart = { items: [expectedItem], totalItems: 1, totalPrice: 24.5 };
    await cartPage.mockCart([product]);
    await productDetailsPage.mockProduct(product);
    await productDetailsPage.gotoProduct(product.id);

    const response = await waitForApiResponse(page, "POST", apiEndpoints.cartItems, () =>
      productDetailsPage.addToCartButton.click()
    );
    const addedCart = await response.json();
    await productDetailsPage.cartIcon.click();

    expect(response.status()).toBe(200);
    expect(response.request().postDataJSON()).toEqual(expectedItem);
    expect(addedCart).toMatchObject(expectedCart);
    await expect(page).toHaveURL("/cart");
    await expect(cartPage.links.product(product.id)).toHaveText(expectedProductName);
    await expect(cartPage.summaryTotalPrice).toHaveText(expectedTotal);
    await expect(cartPage.cartCounter).toHaveText(expectedCounter);
  });

  test("updating an item quantity refreshes the cart totals and counter", async ({
    page,
    cartPage,
    productDetailsPage,
  }) => {
    const expectedProductName = "Sony Headphones";
    const expectedQuantity = "2";
    const expectedUnitPrice = "$24.50";
    const expectedTotal = "$49.00";
    const product = generateProduct(8, { name: expectedProductName, price: 24.5, stockQuantity: 5 });
    const expectedUpdate = { quantity: 2 };
    const expectedCart = { items: [{ productId: product.id, ...expectedUpdate }], totalItems: 2, totalPrice: 49 };
    await cartPage.mockCart([product]);
    await productDetailsPage.mockProduct(product);
    await productDetailsPage.gotoProduct(product.id);
    await waitForApiResponse(page, "POST", apiEndpoints.cartItems, () => productDetailsPage.addToCartButton.click());
    await cartPage.goto();

    const response = await waitForApiResponse(page, "PUT", apiEndpoints.cartItem(product.id), () =>
      cartPage.increaseItemQuantity(product.id)
    );

    expect(response.status()).toBe(200);
    expect(response.request().postDataJSON()).toEqual(expectedUpdate);
    expect(await response.json()).toMatchObject(expectedCart);
    await expect(cartPage.links.product(product.id)).toHaveText(expectedProductName);
    await expect(cartPage.links.product(product.id)).toHaveAttribute("href", `/products/${product.id}`);
    await expect(cartPage.itemQuantity(product.id)).toHaveText(expectedQuantity);
    await expect(cartPage.itemUnitPrice(product.id)).toHaveText(expectedUnitPrice);
    await expect(cartPage.itemTotalPrice(product.id)).toHaveText(expectedTotal);
    await expect(cartPage.summaryItemCount).toHaveText(expectedQuantity);
    await expect(cartPage.summaryTotalPrice).toHaveText(expectedTotal);
    await expect(cartPage.cartCounter).toHaveText(expectedQuantity);
    await expect(cartPage.buttons.decreaseQuantity(product.id)).toBeEnabled();
    await expect(cartPage.buttons.remove(product.id)).toBeEnabled();
    await expect(cartPage.buttons.clear).toBeEnabled();
    await expect(cartPage.buttons.checkout).toBeEnabled();
  });

  test("removing the last item empties the cart and hides the counter", async ({
    page,
    cartPage,
    productDetailsPage,
  }) => {
    const expectedCart = { items: [], totalItems: 0, totalPrice: 0 };
    const product = generateProduct(8, { stockQuantity: 5 });
    await cartPage.mockCart([product]);
    await productDetailsPage.mockProduct(product);
    await productDetailsPage.gotoProduct(product.id);
    await waitForApiResponse(page, "POST", apiEndpoints.cartItems, () => productDetailsPage.addToCartButton.click());
    await cartPage.goto();

    const response = await waitForApiResponse(page, "DELETE", apiEndpoints.cartItem(product.id), () =>
      cartPage.removeItem(product.id)
    );

    expect(response.status()).toBe(200);
    expect(await response.json()).toMatchObject(expectedCart);
    await expect(cartPage.item(product.id)).toHaveCount(0);
    await expect(cartPage.emptyCart).toBeVisible();
    await expect(cartPage.summary).toBeHidden();
    await expect(cartPage.cartCounter).toBeHidden();
  });

  test("removing one item preserves the other item after the cart is opened again", async ({
    page,
    cartPage,
    productDetailsPage,
  }) => {
    const expectedProductName = "Desk Lamp";
    const expectedCounter = "1";
    const expectedTotal = "$18.25";
    const removedProduct = generateProduct(8, { price: 24.5, stockQuantity: 5 });
    const remainingProduct = generateProduct(7, { name: expectedProductName, price: 18.25, stockQuantity: 5 });
    const products = [removedProduct, remainingProduct];
    const expectedCart = { items: [{ productId: remainingProduct.id, quantity: 1 }], totalItems: 1, totalPrice: 18.25 };
    await cartPage.mockCart(products);
    for (const product of products) {
      await productDetailsPage.mockProduct(product);
      await productDetailsPage.gotoProduct(product.id);
      await waitForApiResponse(page, "POST", apiEndpoints.cartItems, () => productDetailsPage.addToCartButton.click());
    }
    await cartPage.goto();

    const response = await waitForApiResponse(page, "DELETE", apiEndpoints.cartItem(removedProduct.id), () =>
      cartPage.removeItem(removedProduct.id)
    );
    const cartAfterRemoval = await response.json();
    await cartPage.goto();

    expect(response.status()).toBe(200);
    expect(cartAfterRemoval).toMatchObject(expectedCart);
    await expect(cartPage.item(removedProduct.id)).toHaveCount(0);
    await expect(cartPage.links.product(remainingProduct.id)).toHaveText(expectedProductName);
    await expect(cartPage.summaryTotalPrice).toHaveText(expectedTotal);
    await expect(cartPage.cartCounter).toHaveText(expectedCounter);
  });

  test("accepting the clear cart confirmation removes all items", async ({ page, cartPage, productDetailsPage }) => {
    const expectedConfirmation = "Are you sure you want to clear your cart?";
    const expectedCart = { items: [], totalItems: 0, totalPrice: 0 };
    const products = [generateProduct(8, { stockQuantity: 5 }), generateProduct(7, { stockQuantity: 5 })];
    await cartPage.mockCart(products);
    for (const product of products) {
      await productDetailsPage.mockProduct(product);
      await productDetailsPage.gotoProduct(product.id);
      await waitForApiResponse(page, "POST", apiEndpoints.cartItems, () => productDetailsPage.addToCartButton.click());
    }
    await cartPage.goto();

    const [dialog, response] = await Promise.all([
      page.waitForEvent("dialog"),
      waitForApiResponse(page, "DELETE", apiEndpoints.cart, () => cartPage.clearCart()),
    ]);

    expect(dialog.type()).toBe("confirm");
    expect(dialog.message()).toBe(expectedConfirmation);
    expect(response.status()).toBe(200);
    expect(await response.json()).toMatchObject(expectedCart);
    for (const product of products) {
      await expect(cartPage.item(product.id)).toHaveCount(0);
    }
    await expect(cartPage.emptyCart).toBeVisible();
    await expect(cartPage.summary).toBeHidden();
    await expect(cartPage.cartCounter).toBeHidden();
  });
});
