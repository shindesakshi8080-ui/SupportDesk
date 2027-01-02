import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { loginMock, registerMock } = vi.hoisted(() => ({
  loginMock: vi.fn(),
  registerMock: vi.fn(),
}));

vi.mock("../lib/api-client", () => ({
  ApiClientError: class ApiClientError extends Error {},
  login: loginMock,
  register: registerMock,
}));

import LoginPage from "./LoginPage";

const registrationResponse = {
  data: {
    user: {
      id: "customer-id",
      name: "Sam Customer",
      email: "sam@example.test",
      role: "CUSTOMER",
      createdAt: "2026-01-15T10:30:00.000Z",
    },
    token: "registration-token",
  },
  error: null,
  meta: {},
};

describe("LoginPage registration", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("validates name, email, and minimum password length", async () => {
    const user = userEvent.setup();
    render(<LoginPage onAuthenticated={vi.fn()} />);

    await user.click(screen.getByRole("button", { name: "Create an account" }));
    const form = screen.getByRole("form", { name: "Create account" });
    await user.click(within(form).getByRole("button", { name: "Create account" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Enter your name.");

    await user.type(screen.getByRole("textbox", { name: /Full name/ }), "Sam Customer");
    await user.type(screen.getByRole("textbox", { name: /Email address/ }), "not-an-email");
    await user.type(screen.getByLabelText(/Password/), "short");
    await user.click(within(form).getByRole("button", { name: "Create account" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Enter a valid email address.");

    await user.clear(screen.getByRole("textbox", { name: /Email address/ }));
    await user.type(screen.getByRole("textbox", { name: /Email address/ }), "sam@example.test");
    await user.click(within(form).getByRole("button", { name: "Create account" }));
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Use a password with at least 8 characters."
    );
    expect(registerMock).not.toHaveBeenCalled();
  });

  it("registers and returns to login with the same credentials", async () => {
    const user = userEvent.setup();
    const onAuthenticated = vi.fn();
    registerMock.mockResolvedValue(registrationResponse);
    loginMock.mockResolvedValue(registrationResponse);
    render(<LoginPage onAuthenticated={onAuthenticated} />);

    await user.click(screen.getByRole("button", { name: "Create an account" }));
    await user.type(screen.getByRole("textbox", { name: /Full name/ }), "Sam Customer");
    await user.type(screen.getByRole("textbox", { name: /Email address/ }), "sam@example.test");
    await user.type(screen.getByLabelText(/Password/), "example-password");
    await user.click(screen.getByRole("button", { name: "Create account" }));

    await waitFor(() => {
      expect(registerMock).toHaveBeenCalledWith(
        "Sam Customer",
        "sam@example.test",
        "example-password"
      );
    });
    expect(screen.getByRole("status")).toHaveTextContent(
      "Your account is ready. Sign in with the email and password you just registered."
    );
    expect(screen.getByRole("textbox", { name: /Email address/ })).toHaveValue(
      "sam@example.test"
    );
    expect(screen.getByLabelText(/Password/)).toHaveValue("example-password");

    await user.click(
      within(screen.getByRole("form", { name: "Sign in" })).getByRole("button", {
        name: "Sign in",
      })
    );
    await waitFor(() => {
      expect(loginMock).toHaveBeenCalledWith("sam@example.test", "example-password");
      expect(onAuthenticated).toHaveBeenCalledWith(
        registrationResponse.data.user,
        "registration-token"
      );
    });
  });
});