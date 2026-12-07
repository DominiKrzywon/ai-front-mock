import { faker } from "@faker-js/faker";
import { ProductCategory } from "../enums/productCategory.js";
import type { Product } from "../types/product.js";

export function generateProduct(id: number): Product {
  const dateInThePase = faker.date.past().toISOString();

  return {
    id,
    name: faker.commerce.productName(),
    description: faker.commerce.productDescription(),
    price: Number(faker.commerce.price({ min: 10, max: 2000 })),
    stockQuantity: faker.number.int({ min: 0, max: 200 }),
    category: faker.helpers.enumValue(ProductCategory),
    imageUrl: faker.image.url(),
    createdAt: dateInThePase,
    updatedAt: dateInThePase,
    averageRating: null,
    reviewCount: 0,
  };
}

export function generateProducts(count = 8): Product[] {
  const products: Product[] = [];

  for (let id = count; id >= 1; id--) {
    products.push(generateProduct(id));
  }

  return products;
}
