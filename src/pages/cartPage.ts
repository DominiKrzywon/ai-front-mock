import { BasePage } from "@pages/basePage";
import type { Locator, Page } from "@playwright/test";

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
}
