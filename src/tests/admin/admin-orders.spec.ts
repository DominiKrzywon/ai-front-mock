import { test } from "@fixtures/adminFixture";
import { apiEndpoints } from "@helpers/apiEndpoints";
import { generateOrder } from "@helpers/ordersGenerator";
import { generateProduct } from "@helpers/productsGenerator";
import { waitForApiResponse } from "@helpers/waitForApiResponse";
import { expect } from "@playwright/test";
import type { Order } from "@typings/checkout";
import { OrderStatus } from "../../enums/orderStatus";

function paidOrder(id: number): Order {
  const address = { street: "123 Main St", city: "Warsaw", state: "Mazovia", zipCode: "00-001", country: "Poland" };
  const product = generateProduct(9001, { name: "Mock cable", price: 20 });
  const cart = {
    username: "mock-customer",
    items: [{ productId: product.id, quantity: 1 }],
    totalItems: 1,
    totalPrice: product.price,
  };
  return { ...generateOrder(id, cart, [product], address), status: OrderStatus.PAID };
}

test.describe("Admin orders", { tag: "@admin" }, () => {
  test("updates an order status and shows it in the filtered list", async ({ adminOrdersPage, page }) => {
    // Arrange
    const expectedStatus = OrderStatus.SHIPPED;
    const order = paidOrder(9001);
    const otherOrder = paidOrder(9002);
    const expectedDetailTitle = `Order #${order.id}`;
    const statusUpdates = await adminOrdersPage.mockOrders([order, otherOrder]);
    await adminOrdersPage.goto();
    await expect(adminOrdersPage.listStatus(order.id)).toHaveText(order.status);

    // Act
    await adminOrdersPage.detailsLink(order.id).click();
    await expect(adminOrdersPage.detailTitle).toHaveText(expectedDetailTitle);
    await adminOrdersPage.detailStatusSelect.selectOption(expectedStatus);
    const updateResponse = await waitForApiResponse(page, "PUT", apiEndpoints.orderStatus(order.id), () =>
      adminOrdersPage.updateStatusButton.click()
    );

    // Assert
    expect(updateResponse.status()).toBe(200);
    expect(updateResponse.request().postDataJSON()).toBe(expectedStatus);
    await expect(page).toHaveURL(`/orders/${order.id}`);
    await expect(adminOrdersPage.detailStatus).toHaveText(expectedStatus);

    await adminOrdersPage.goto();
    await expect(adminOrdersPage.listStatus(order.id)).toHaveText(expectedStatus);
    await expect(adminOrdersPage.listStatus(otherOrder.id)).toHaveText(otherOrder.status);
    const listResponse = await waitForApiResponse(page, "GET", apiEndpoints.adminOrders, () =>
      adminOrdersPage.statusFilter.selectOption(expectedStatus)
    );
    expect(listResponse.status()).toBe(200);
    expect(Object.fromEntries(new URL(listResponse.url()).searchParams)).toEqual({
      page: "0",
      size: "10",
      status: expectedStatus,
    });
    await expect(adminOrdersPage.listStatus(order.id)).toHaveText(expectedStatus);
    await expect(adminOrdersPage.detailsLink(otherOrder.id)).toHaveCount(0);
    expect(statusUpdates()).toBe(1);
  });

  test("shows the empty state when no order matches the status filter", async ({ adminOrdersPage, page }) => {
    // Arrange
    const expectedEmptyMessage = "No orders found";
    const order = paidOrder(9001);
    const statusUpdates = await adminOrdersPage.mockOrders([order]);
    await adminOrdersPage.goto();
    await expect(adminOrdersPage.title).toHaveText("Manage Orders");
    await expect(adminOrdersPage.listStatus(order.id)).toHaveText(order.status);

    // Act
    const listResponse = await waitForApiResponse(page, "GET", apiEndpoints.adminOrders, () =>
      adminOrdersPage.statusFilter.selectOption(OrderStatus.SHIPPED)
    );

    // Assert
    expect(listResponse.status()).toBe(200);
    expect(Object.fromEntries(new URL(listResponse.url()).searchParams)).toEqual({
      page: "0",
      size: "10",
      status: OrderStatus.SHIPPED,
    });
    await expect(adminOrdersPage.emptyOrders).toHaveText(expectedEmptyMessage);
    await expect(adminOrdersPage.listStatus(order.id)).toBeHidden();
    expect(statusUpdates()).toBe(0);
  });
});
