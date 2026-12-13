import type { Cart } from "@typings/cart";
import type { Order, ShippingAddress } from "@typings/checkout";
import type { Product } from "@typings/product";
import { OrderStatus } from "../enums/orderStatus";

export function generateOrder(
  id: number,
  cart: Cart,
  products: readonly Pick<Product, "id" | "name" | "price">[],
  shippingAddress: ShippingAddress
): Order {
  const timestamp = new Date().toISOString();
  return {
    id,
    username: cart.username,
    items: cart.items.map(({ productId, quantity }, index) => {
      const product = products.find(({ id }) => id === productId);
      if (!product) throw new Error(`Missing product ${productId} in mock order ${id}.`);
      return {
        id: index + 1,
        productId,
        quantity,
        productName: product.name,
        unitPrice: product.price,
        totalPrice: (Math.round(product.price * 100) * quantity) / 100,
      };
    }),
    subtotalAmount: cart.totalPrice,
    discountAmount: 0,
    totalAmount: cart.totalPrice,
    status: OrderStatus.PENDING,
    shippingAddress,
    createdAt: timestamp,
    updatedAt: timestamp,
  };
}
