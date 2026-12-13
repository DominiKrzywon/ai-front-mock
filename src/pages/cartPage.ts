import { apiEndpoints, apiRoute } from "@helpers/apiEndpoints";
import { demoClientUser } from "@helpers/users";
import { BasePage } from "@pages/basePage";
import type { Locator, Page } from "@playwright/test";
import type { Cart, CartItem, CartItemQuantity, CartMock } from "@typings/cart";
import type { Product } from "@typings/product";

export class CartPage extends BasePage {
  private readonly content: Locator;
  readonly title: Locator;
  readonly emptyCart: Locator;
  readonly summary: Locator;
  readonly summaryItemCount: Locator;
  readonly summaryTotalPrice: Locator;
  readonly buttons: {
    checkout: Locator;
    clear: Locator;
    increaseQuantity: (productId: number) => Locator;
    decreaseQuantity: (productId: number) => Locator;
    updateQuantity: (productId: number) => Locator;
    remove: (productId: number) => Locator;
  };
  readonly links: {
    continueShopping: Locator;
    browseProducts: Locator;
    product: (productId: number) => Locator;
  };

  constructor(page: Page) {
    super(page, "/cart");
    this.content = page.getByTestId("cart-page");
    this.title = this.content.getByTestId("cart-title");
    this.emptyCart = this.content.getByTestId("cart-empty");
    this.summary = this.content.getByTestId("cart-summary");
    this.summaryItemCount = this.summary.getByTestId("cart-summary-items-count");
    this.summaryTotalPrice = this.summary.getByTestId("cart-summary-total-price");
    this.buttons = {
      checkout: this.summary.getByTestId("cart-checkout-button"),
      clear: this.summary.getByTestId("cart-clear-button"),
      increaseQuantity: (id) => this.item(id).getByTestId(`cart-item-increase-${id}`),
      decreaseQuantity: (id) => this.item(id).getByTestId(`cart-item-decrease-${id}`),
      updateQuantity: (id) => this.item(id).getByTestId(`cart-item-update-${id}`),
      remove: (id) => this.item(id).getByTestId(`cart-item-remove-${id}`),
    };
    this.links = {
      continueShopping: this.content.getByTestId("cart-continue-shopping"),
      browseProducts: this.emptyCart.getByTestId("cart-browse-products"),
      product: (id) => this.item(id).getByTestId(`cart-item-name-${id}`),
    };
  }

  item(productId: number): Locator {
    return this.content.getByTestId(`cart-item-${productId}`);
  }

  itemQuantity(productId: number): Locator {
    return this.item(productId).getByTestId(`cart-item-quantity-${productId}`);
  }

  itemUnitPrice(productId: number): Locator {
    return this.item(productId).getByTestId(`cart-item-price-${productId}`);
  }

  itemTotalPrice(productId: number): Locator {
    return this.item(productId).getByTestId(`cart-item-total-${productId}`);
  }

  async increaseItemQuantity(productId: number): Promise<void> {
    await this.buttons.increaseQuantity(productId).click();
    await this.buttons.updateQuantity(productId).click();
  }

  async removeItem(productId: number): Promise<void> {
    await this.buttons.remove(productId).click();
  }

  async clearCart(): Promise<void> {
    this.page.once("dialog", (dialog) => {
      void dialog.accept();
    });
    await this.buttons.clear.click();
  }

  async mockCart(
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

    await this.page.route(apiRoute(apiEndpoints.cart), (route) => {
      const method = route.request().method();
      if (method !== "GET" && method !== "DELETE") return route.fallback();
      if (method === "DELETE") clear();
      return route.fulfill({ json: cartResponse() });
    });

    await this.page.route(apiRoute(apiEndpoints.cartItems), (route) => {
      if (route.request().method() !== "POST") return route.fallback();
      const { productId, quantity }: CartItem = route.request().postDataJSON();
      if (!pricesInCents.has(productId)) return route.fulfill({ status: 404 });
      quantities.set(productId, quantity);
      return route.fulfill({ json: cartResponse() });
    });

    await this.page.route(apiRoute(apiEndpoints.cartItem("*")), (route) => {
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
}
