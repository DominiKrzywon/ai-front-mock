export const apiEndpoints = {
  signIn: "/api/v1/users/signin",
  productsSearch: "/api/v1/products/search",
  productDetails: (id: number) => `/api/v1/products/${id}`,
  cartItems: "/api/v1/cart/items",
  currentUser: "/api/v1/users/me",
} as const;

export const apiRoute = (endpoint: string, apiURL = process.env.API_URL): string =>
  apiURL ? new URL(endpoint, apiURL).href : `**${endpoint}`;
