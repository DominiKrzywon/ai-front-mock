import { test } from "@fixtures/registerFixture";
import { apiEndpoints } from "@helpers/apiEndpoints";
import { waitForApiResponse } from "@helpers/waitForApiResponse";
import { mockDuplicateUsername, mockRegistrationSuccess } from "@mock/registerMock";
import { expect } from "@playwright/test";
import type { Registration } from "@typings/registration";

const registration: Registration = {
  username: "mock-register",
  email: "mock-register@example.test",
  password: "MockPassword123!",
  firstName: "Mock",
  lastName: "Tester",
};

test.use({ storageState: { cookies: [], origins: [] } });

test.describe("Registration", { tag: "@register" }, () => {
  test("requires all fields before submitting", async ({ page, registerPage }) => {
    // Arrange
    const expectedErrors = {
      username: "Username is required",
      email: "Email is required",
      password: "Password is required",
      firstName: "First name is required",
      lastName: "Last name is required",
    };
    await registerPage.goto();

    // Act
    await registerPage.submitButton.click();

    // Assert
    await expect(registerPage.fieldError("username")).toHaveText(expectedErrors.username);
    await expect(registerPage.fieldError("email")).toHaveText(expectedErrors.email);
    await expect(registerPage.fieldError("password")).toHaveText(expectedErrors.password);
    await expect(registerPage.fieldError("firstName")).toHaveText(expectedErrors.firstName);
    await expect(registerPage.fieldError("lastName")).toHaveText(expectedErrors.lastName);
    await expect(page).toHaveURL("/register");
  });

  test("rejects values below the minimum lengths", async ({ registerPage }) => {
    // Arrange
    const expectedErrors = {
      username: "Username must be at least 4 characters",
      password: "Password must be at least 8 characters",
      firstName: "First name must be at least 4 characters",
      lastName: "Last name must be at least 4 characters",
    };
    await registerPage.goto();
    await registerPage.fill({ ...registration, username: "abc", password: "short", firstName: "Ann", lastName: "Lee" });

    // Act
    await registerPage.submitButton.click();

    // Assert
    await expect(registerPage.fieldError("username")).toHaveText(expectedErrors.username);
    await expect(registerPage.fieldError("password")).toHaveText(expectedErrors.password);
    await expect(registerPage.fieldError("firstName")).toHaveText(expectedErrors.firstName);
    await expect(registerPage.fieldError("lastName")).toHaveText(expectedErrors.lastName);
  });

  test("rejects a malformed email address before submitting", async ({ page, registerPage }) => {
    // Arrange
    const email = registerPage.input("email");
    await registerPage.goto();
    await registerPage.fill({ ...registration, email: "invalid" });

    // Act
    await registerPage.submitButton.click();

    // Assert
    expect(await email.evaluate((input: HTMLInputElement) => input.validity.typeMismatch)).toBe(true);
    await expect(email).toBeFocused();
    await expect(page).toHaveURL("/register");
  });

  test("submits registration data and redirects to sign in", async ({ page, registerPage, loginPage }) => {
    // Arrange
    const expectedFeedback = "Registration successful! You can now log in.";
    await mockRegistrationSuccess(page);
    await registerPage.goto();
    await registerPage.fill(registration);

    // Act
    const response = await waitForApiResponse(page, "POST", apiEndpoints.signUp, () =>
      registerPage.submitButton.click()
    );

    // Assert
    expect(response.status()).toBe(201);
    expect(response.request().postDataJSON()).toEqual(registration);
    expect(await response.request().headerValue("authorization")).toBeNull();
    await expect(registerPage.feedback).toHaveText(expectedFeedback);
    await expect(page).toHaveURL("/login");
    await expect(loginPage.form).toBeVisible();
  });

  test("shows a username conflict and keeps the form available", async ({ page, registerPage }) => {
    // Arrange
    const expectedFeedback = "Username already exists";
    await mockDuplicateUsername(page);
    await registerPage.goto();
    await registerPage.fill(registration);

    // Act
    const response = await waitForApiResponse(page, "POST", apiEndpoints.signUp, () =>
      registerPage.submitButton.click()
    );

    // Assert
    expect(response.status()).toBe(400);
    await expect(registerPage.feedback).toHaveText(expectedFeedback);
    await expect(page).toHaveURL("/register");
    await expect(registerPage.input("username")).toHaveValue(registration.username);
    await expect(registerPage.submitButton).toBeEnabled();
  });
});
