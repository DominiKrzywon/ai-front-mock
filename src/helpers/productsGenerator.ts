import { faker } from "@faker-js/faker";
import type { Product } from "@typings/product";
import { ProductCategory } from "../enums/productCategory.js";

export function generateProduct(id: number, overrides: Partial<Omit<Product, "id">> = {}): Product {
  const timestamp = faker.date.past().toISOString();

  return {
    id,
    name: faker.commerce.productName(),
    description: faker.commerce.productDescription(),
    price: Number(faker.commerce.price({ min: 10, max: 2000 })),
    stockQuantity: faker.number.int({ min: 0, max: 200 }),
    category: faker.helpers.enumValue(ProductCategory),
    imageUrl: faker.image.url(),
    createdAt: timestamp,
    updatedAt: timestamp,
    averageRating: null,
    reviewCount: 0,
    ...overrides,
  };
}

export function generateProducts(count = 8): Product[] {
  const products: Product[] = [];

  for (let id = count; id >= 1; id--) {
    const product = generateProduct(id);
    product.name = `${id}. ${product.name}`;
    products.push(product);
  }

  return products;
}
