import { apiEndpoints, apiRoute } from "@helpers/apiEndpoints";
import { demoClientUser } from "@helpers/users";
import type { Page } from "@playwright/test";
import type { Cart, CartItem, CartItemQuantity, CartMock } from "@typings/cart";
import type { Product } from "@typings/product";

export async function mockCart(
  page: Page,
  products: readonly Pick<Product, "id" | "price">[],
  initialItems: readonly CartItem[] = []
): Promise<CartMock> {
  const quantities = new Map(initialItems.map(({ productId, quantity }) => [productId, quantity]));
  const pricesInCents = new Map(products.map(({ id, price }) => [id, Math.round(price * 100)]));
  const clear = () => quantities.clear();

  const cartResponse = (): Cart => {
    const items = Array.from(quantities, ([productId, quantity]) => ({ productId, quantity }));
    const totalItems = items.reduce((total, { quantity }) => total + quantity, 0);
    const totalCents = items.reduce(
      (total, { productId, quantity }) => total + (pricesInCents.get(productId) ?? 0) * quantity,
      0
    );
    return { username: demoClientUser.username, items, totalPrice: totalCents / 100, totalItems };
  };

  await page.route(apiRoute(apiEndpoints.cart), (route) => {
    const method = route.request().method();
    if (method !== "GET" && method !== "DELETE") return route.fallback();
    if (method === "DELETE") clear();
    return route.fulfill({ json: cartResponse() });
  });

  await page.route(apiRoute(apiEndpoints.cartItems), (route) => {
    if (route.request().method() !== "POST") return route.fallback();
    const { productId, quantity }: CartItem = route.request().postDataJSON();
    if (!pricesInCents.has(productId)) return route.fulfill({ status: 404 });
    quantities.set(productId, quantity);
    return route.fulfill({ json: cartResponse() });
  });

  await page.route(apiRoute(apiEndpoints.cartItem("*")), (route) => {
    const request = route.request();
    const method = request.method();
    if (method !== "PUT" && method !== "DELETE") return route.fallback();
    const productId = Number(new URL(request.url()).pathname.split("/").at(-1));
    if (method === "DELETE") {
      quantities.delete(productId);
      return route.fulfill({ json: cartResponse() });
    }
    if (!quantities.has(productId)) return route.fulfill({ status: 404 });
    const { quantity }: CartItemQuantity = request.postDataJSON();
    quantities.set(productId, quantity);
    return route.fulfill({ json: cartResponse() });
  });

  return { snapshot: cartResponse, clear };
}
