import { generateOrder } from "@helpers/ordersGenerator";
import type { Order } from "@typings/checkout";
import type { Product } from "@typings/product";

export function adminOrder(id: number, product: Product, status: Order["status"], street = "123 Main St"): Order {
  const address = { street, city: "Warsaw", state: "Mazovia", zipCode: "00-001", country: "Poland" };
  const cart = {
    username: "mock-customer",
    items: [{ productId: product.id, quantity: 1 }],
    totalItems: 1,
    totalPrice: product.price,
  };
  return { ...generateOrder(id, cart, [product], address), status };
}
