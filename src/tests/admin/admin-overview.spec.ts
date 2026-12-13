import { test } from "@fixtures/adminFixture";
import { generateOrder } from "@helpers/ordersGenerator";
import { generateProduct } from "@helpers/productsGenerator";
import { expect } from "@playwright/test";
import type { ShippingAddress } from "@typings/checkout";
import { OrderStatus } from "../../enums/orderStatus";

test.describe("Admin overview", { tag: "@admin" }, () => {
  test("shows dashboard totals, recent orders, and low stock products", async ({ adminOverviewPage }) => {
    // Arrange
    const expectedTitle = "Admin Dashboard";
    const expectedProductCount = "4";
    const expectedOrderCount = "3";
    const expectedPendingCount = "1";
    const expectedRevenue = "$30.00";
    const zeroStockProduct = generateProduct(9001, { name: "Mock zero stock", price: 10, stockQuantity: 0 });
    const lowStockProduct = generateProduct(9002, { name: "Mock low stock", price: 20, stockQuantity: 3 });
    const thresholdProduct = generateProduct(9003, { name: "Mock threshold stock", price: 70, stockQuantity: 5 });
    const plentifulProduct = generateProduct(9004, { name: "Mock plentiful stock", stockQuantity: 10 });
    const products = [zeroStockProduct, lowStockProduct, thresholdProduct, plentifulProduct];
    const address: ShippingAddress = {
      street: "123 Main Street",
      city: "Warsaw",
      state: "Mazovia",
      zipCode: "00-001",
      country: "Poland",
    };
    const orderSeeds = [
      [zeroStockProduct, OrderStatus.PENDING],
      [lowStockProduct, OrderStatus.PAID],
      [thresholdProduct, OrderStatus.CANCELLED],
    ] as const;
    const orders = orderSeeds.map(([product, status], index) => {
      const cart = {
        username: "mock-customer",
        items: [{ productId: product.id, quantity: 1 }],
        totalPrice: product.price,
        totalItems: 1,
      };
      return {
        ...generateOrder(9001 + index, cart, [product], address),
        status,
      };
    });
    await adminOverviewPage.mockOverview(products, orders);

    // Act
    await adminOverviewPage.goto();

    // Assert
    await expect(adminOverviewPage.title).toHaveText(expectedTitle);
    await expect(adminOverviewPage.totalProducts.getByText(expectedProductCount, { exact: true })).toBeVisible();
    await expect(adminOverviewPage.totalOrders.getByText(expectedOrderCount, { exact: true })).toBeVisible();
    await expect(adminOverviewPage.pendingOrders.getByText(expectedPendingCount, { exact: true })).toBeVisible();
    await expect(adminOverviewPage.revenue).toHaveText(expectedRevenue);
    for (const order of orders) {
      await expect(adminOverviewPage.recentOrders.getByText(`Order #${order.id}`, { exact: true })).toBeVisible();
      await expect(adminOverviewPage.recentOrderStatus(order.id)).toHaveText(order.status);
    }
    for (const product of [zeroStockProduct, lowStockProduct]) {
      await expect(adminOverviewPage.lowStockProducts.getByText(product.name, { exact: true })).toBeVisible();
    }
    for (const product of [thresholdProduct, plentifulProduct]) {
      await expect(adminOverviewPage.lowStockProducts.getByText(product.name, { exact: true })).toHaveCount(0);
    }
    await expect(adminOverviewPage.links.products).toHaveAttribute("href", "/admin/products");
    await expect(adminOverviewPage.links.orders).toHaveAttribute("href", "/admin/orders");
    await expect(adminOverviewPage.links.inventory).toHaveAttribute("href", "/admin/inventory");
  });

  test("shows zero totals and empty sections when there is no activity", async ({ adminOverviewPage }) => {
    // Arrange
    const expectedCount = "0";
    const expectedRevenue = "$0.00";
    const expectedNoRecentOrders = "No orders found";
    const expectedNoLowStockProducts = "No low stock products";
    await adminOverviewPage.mockOverview([], []);

    // Act
    await adminOverviewPage.goto();

    // Assert
    await expect(adminOverviewPage.totalProducts.getByText(expectedCount, { exact: true })).toBeVisible();
    await expect(adminOverviewPage.totalOrders.getByText(expectedCount, { exact: true })).toBeVisible();
    await expect(adminOverviewPage.pendingOrders.getByText(expectedCount, { exact: true })).toBeVisible();
    await expect(adminOverviewPage.revenue).toHaveText(expectedRevenue);
    await expect(adminOverviewPage.noRecentOrders).toHaveText(expectedNoRecentOrders);
    await expect(adminOverviewPage.noLowStockProducts).toHaveText(expectedNoLowStockProducts);
  });
});
