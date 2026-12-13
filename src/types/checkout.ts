import type { CheckoutField } from "../enums/checkoutField";
import type { OrderStatus } from "../enums/orderStatus";

export type ShippingAddress = Record<CheckoutField, string>;

export type OrderItem = {
  id: number;
  productId: number;
  productName: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
};

export type Order = {
  id: number;
  username: string;
  items: OrderItem[];
  subtotalAmount: number;
  discountAmount: number;
  totalAmount: number;
  status: OrderStatus;
  shippingAddress: ShippingAddress;
  createdAt: string;
  updatedAt: string;
};

export type TaxPreview = {
  country: string;
  rate: number;
  taxAmount: number;
  netAmount: number;
  totalAmount: number;
};

export type OrderValidationErrors = Partial<Record<CheckoutField, string>>;
export type OrderError = { message: string };
