export type CartItemQuantity = {
  quantity: number;
};

export type CartItem = CartItemQuantity & {
  productId: number;
};

export type Cart = {
  username: string;
  items: CartItem[];
  totalPrice: number;
  totalItems: number;
};

export type CartMock = {
  snapshot: () => Cart;
  clear: () => void;
};
