export const apiEndpoints = {
  signIn: "/api/v1/users/signin",
  productsSearch: "/api/v1/products/search",
  productDetails: (id: number) => `/api/v1/products/${id}`,
  cart: "/api/v1/cart",
  cartItems: "/api/v1/cart/items",
  cartItem: (productId: number | "*") => `/api/v1/cart/items/${productId}`,
  currentUser: "/api/v1/users/me",
} as const;

export const apiRoute = (endpoint: string): string =>
  new URL(endpoint, process.env.API_URL || process.env.BASE_URL).href;
