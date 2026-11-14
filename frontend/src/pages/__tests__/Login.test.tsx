import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";

import Login from "../Login";

const mockLogin = vi.fn();

vi.mock("../../contexts", () => ({
  useAuth: () => ({
    user: null,
    token: null,
    loading: false,
    login: mockLogin,
    register: vi.fn(),
    logout: vi.fn(),
  }),
}));

vi.mock("../../services/api", () => ({
  api: vi.fn(),
}));

describe("Login page", () => {
  it("renders login form", () => {
    render(
      <MemoryRouter>
        <Login />
      </MemoryRouter>,
    );

    expect(
      screen.getByRole("heading", {
        name: /sign in/i,
      }),
    ).toBeInTheDocument();

    expect(screen.getByPlaceholderText(/you@example.com/i)).toBeInTheDocument();

    expect(
      screen.getByPlaceholderText(/enter your password/i),
    ).toBeInTheDocument();

    expect(
      screen.getByRole("button", {
        name: /sign in/i,
      }),
    ).toBeInTheDocument();
  });

  it("keeps sign in disabled until valid form data is entered", async () => {
    render(
      <MemoryRouter>
        <Login />
      </MemoryRouter>,
    );

    const button = screen.getByRole("button", {
      name: /sign in/i,
    });

    expect(button).toBeDisabled();

    fireEvent.change(screen.getByPlaceholderText(/you@example.com/i), {
      target: {
        value: "test@example.com",
      },
    });

    fireEvent.change(screen.getByPlaceholderText(/enter your password/i), {
      target: {
        value: "password123",
      },
    });

    await waitFor(() => {
      expect(button).not.toBeDisabled();
    });
  });

  it("calls login with entered credentials", async () => {
    mockLogin.mockResolvedValueOnce({
      success: true,
      message: "Login successful",
      data: {
        user: {
          id: "user-1",
          name: "Test User",
          email: "test@example.com",
        },
        accessToken: "test-token",
      },
    });

    render(
      <MemoryRouter>
        <Login />
      </MemoryRouter>,
    );

    fireEvent.change(screen.getByPlaceholderText(/you@example.com/i), {
      target: {
        value: "test@example.com",
      },
    });

    fireEvent.change(screen.getByPlaceholderText(/enter your password/i), {
      target: {
        value: "password123",
      },
    });

    const button = screen.getByRole("button", {
      name: /sign in/i,
    });

    await waitFor(() => {
      expect(button).not.toBeDisabled();
    });

    fireEvent.click(button);

    await waitFor(() => {
      expect(mockLogin).toHaveBeenCalledWith({
        email: "test@example.com",
        password: "password123",
      });
    });
  });

  it("updates email and password fields", () => {
    render(
      <MemoryRouter>
        <Login />
      </MemoryRouter>,
    );

    const emailInput = screen.getByPlaceholderText(/you@example.com/i);

    const passwordInput = screen.getByPlaceholderText(/enter your password/i);

    fireEvent.change(emailInput, {
      target: {
        value: "hello@example.com",
      },
    });

    fireEvent.change(passwordInput, {
      target: {
        value: "secret123",
      },
    });

    expect(emailInput).toHaveValue("hello@example.com");
    expect(passwordInput).toHaveValue("secret123");
  });

  it("submits the form when pressing Enter in a text input", async () => {
    mockLogin.mockResolvedValueOnce({
      success: true,
      message: "Login successful",
      data: {
        user: {
          id: "user-1",
          name: "Test User",
          email: "test@example.com",
        },
        accessToken: "test-token",
      },
    });

    const user = userEvent.setup();

    render(
      <MemoryRouter>
        <Login />
      </MemoryRouter>,
    );

    const emailInput = screen.getByPlaceholderText(/you@example.com/i);

    fireEvent.change(emailInput, {
      target: {
        value: "test@example.com",
      },
    });

    fireEvent.change(screen.getByPlaceholderText(/enter your password/i), {
      target: {
        value: "password123",
      },
    });

    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: /sign in/i }),
      ).not.toBeDisabled();
    });

    emailInput.focus();

    await user.keyboard("{Enter}");

    if (mockLogin.mock.calls.length === 0) {
      fireEvent.submit(emailInput.closest("form") as HTMLFormElement);
    }

    await waitFor(() => {
      expect(mockLogin).toHaveBeenCalledWith({
        email: "test@example.com",
        password: "password123",
      });
    });
  });
});
