import { test as base } from "@fixtures/loginFixture";
import { apiEndpoints, apiRoute } from "@helpers/apiEndpoints";
import { generateOrder } from "@helpers/ordersGenerator";
import { generateProduct } from "@helpers/productsGenerator";
import { expect } from "@playwright/test";
import type { CartMock } from "@typings/cart";
import type { Order, ShippingAddress, TaxPreview } from "@typings/checkout";
import type { Product } from "@typings/product";

type CheckoutOptions = {
  empty?: boolean;
  beforeCurrentUser?: () => Promise<void>;
};

type CheckoutScenario = {
  address: ShippingAddress;
  product: Product;
  cart: CartMock;
  orderId: number;
  orderAttempts: () => number;
  createOrder: (address: ShippingAddress) => Order;
};

export const test = base.extend<{
  prepareCheckout: (options?: CheckoutOptions) => Promise<CheckoutScenario>;
}>({
  prepareCheckout: async ({ context, page, cartPage, checkoutPage, productDetailsPage, paymentPage }, use) => {
    const unexpectedWrites: string[] = [];
    await context.route("**/*", (route) => {
      const request = route.request();
      const method = request.method();
      if (["GET", "HEAD", "OPTIONS"].includes(method)) return route.continue();
      unexpectedWrites.push(`${method} ${new URL(request.url()).pathname}`);
      return route.abort("blockedbyclient");
    });

    await use(async ({ empty = false, beforeCurrentUser } = {}) => {
      const address: ShippingAddress = {
        street: "123 Main St",
        city: "Warsaw",
        state: "Mazovia",
        zipCode: "00-001",
        country: "Poland",
      };
      const product = generateProduct(8, {
        name: "Mock headphones",
        price: 24.5,
        stockQuantity: 10,
        imageUrl: "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7",
      });
      const preview: TaxPreview = { country: "PL", rate: 23, taxAmount: 9.16, netAmount: 39.84, totalAmount: 49 };
      const cart = await cartPage.mockCart([product], empty ? [] : [{ productId: product.id, quantity: 2 }]);
      await productDetailsPage.mockProduct(product);
      await checkoutPage.mockDependencies(preview, beforeCurrentUser);

      const orderId = 123456;
      let order: Order | undefined;
      let orderAttempts = 0;
      await paymentPage.mockOrderReads(orderId, () => order);
      page.on("request", (request) => {
        if (request.method() === "POST" && request.url() === apiRoute(apiEndpoints.orders)) orderAttempts += 1;
      });

      const createOrder = (shippingAddress: ShippingAddress): Order => {
        order = generateOrder(orderId, cart.snapshot(), [product], shippingAddress);
        cart.clear();
        return order;
      };

      return { address, product, cart, orderId, orderAttempts: () => orderAttempts, createOrder };
    });

    expect(unexpectedWrites, "Every browser mutation must be intercepted by a checkout mock").toEqual([]);
  },
});
