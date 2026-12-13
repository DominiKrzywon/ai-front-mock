export const apiEndpoints = {
  signIn: "/api/v1/users/signin",
  productsSearch: "/api/v1/products/search",
  productDetails: (id: number) => `/api/v1/products/${id}`,
  cart: "/api/v1/cart",
  cartItems: "/api/v1/cart/items",
  cartItem: (productId: number | "*") => `/api/v1/cart/items/${productId}`,
  currentUser: "/api/v1/users/me",
  currencies: "/api/v1/currencies",
  cartTaxPreview: "/api/v1/cart/tax-preview",
  orders: "/api/v1/orders",
  order: (id: number) => `/api/v1/orders/${id}`,
  orderPayments: (id: number) => `/api/v1/orders/${id}/payments`,
} as const;

export const apiRoute = (endpoint: string): string =>
  new URL(endpoint, process.env.API_URL || process.env.BASE_URL).href;
