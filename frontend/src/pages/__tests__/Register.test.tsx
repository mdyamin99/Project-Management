import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";

import Register from "../Register";

const mockRegister = vi.fn();

vi.mock("../../contexts", () => ({
  useAuth: () => ({
    user: null,
    token: null,
    loading: false,
    login: vi.fn(),
    register: mockRegister,
    logout: vi.fn(),
  }),
}));

vi.mock("../../services/api", () => ({
  api: vi.fn(),
}));

describe("Register page", () => {
  it("renders register form", () => {
    render(
      <MemoryRouter>
        <Register />
      </MemoryRouter>,
    );

    expect(
      screen.getByRole("heading", {
        name: /get started/i,
      }),
    ).toBeInTheDocument();

    expect(screen.getByPlaceholderText(/your full name/i)).toBeInTheDocument();

    expect(screen.getByPlaceholderText(/you@example.com/i)).toBeInTheDocument();

    expect(
      screen.getByPlaceholderText(/create a password/i),
    ).toBeInTheDocument();

    expect(
      screen.getByRole("button", {
        name: /create account/i,
      }),
    ).toBeInTheDocument();
  });

  it("keeps create account disabled until valid form data is entered", async () => {
    render(
      <MemoryRouter>
        <Register />
      </MemoryRouter>,
    );

    const button = screen.getByRole("button", {
      name: /create account/i,
    });

    expect(button).toBeDisabled();

    fireEvent.change(screen.getByPlaceholderText(/your full name/i), {
      target: {
        value: "Test User",
      },
    });

    fireEvent.change(screen.getByPlaceholderText(/you@example.com/i), {
      target: {
        value: "test@example.com",
      },
    });

    fireEvent.change(screen.getByPlaceholderText(/create a password/i), {
      target: {
        value: "password123",
      },
    });

    await waitFor(() => {
      expect(button).not.toBeDisabled();
    });
  });

  it("calls register with entered user data", async () => {
    mockRegister.mockResolvedValueOnce({
      success: true,
      message: "Registration successful",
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
        <Register />
      </MemoryRouter>,
    );

    fireEvent.change(screen.getByPlaceholderText(/your full name/i), {
      target: {
        value: "Test User",
      },
    });

    fireEvent.change(screen.getByPlaceholderText(/you@example.com/i), {
      target: {
        value: "test@example.com",
      },
    });

    fireEvent.change(screen.getByPlaceholderText(/create a password/i), {
      target: {
        value: "password123",
      },
    });

    const button = screen.getByRole("button", {
      name: /create account/i,
    });

    await waitFor(() => {
      expect(button).not.toBeDisabled();
    });

    fireEvent.click(button);

    await waitFor(() => {
      expect(mockRegister).toHaveBeenCalledWith({
        name: "Test User",
        email: "test@example.com",
        password: "password123",
      });
    });
  });

  it("updates name, email and password fields", () => {
    render(
      <MemoryRouter>
        <Register />
      </MemoryRouter>,
    );

    const nameInput = screen.getByPlaceholderText(/your full name/i);

    const emailInput = screen.getByPlaceholderText(/you@example.com/i);

    const passwordInput = screen.getByPlaceholderText(/create a password/i);

    fireEvent.change(nameInput, {
      target: {
        value: "Test User",
      },
    });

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

    expect(nameInput).toHaveValue("Test User");
    expect(emailInput).toHaveValue("hello@example.com");
    expect(passwordInput).toHaveValue("secret123");
  });

  it("warns about a typo email domain and disables create account", async () => {
    render(
      <MemoryRouter>
        <Register />
      </MemoryRouter>,
    );

    fireEvent.change(screen.getByPlaceholderText(/your full name/i), {
      target: {
        value: "Test User",
      },
    });

    fireEvent.change(screen.getByPlaceholderText(/you@example.com/i), {
      target: {
        value: "test@gmial.com",
      },
    });

    fireEvent.change(screen.getByPlaceholderText(/create a password/i), {
      target: {
        value: "password123",
      },
    });

    expect(
      await screen.findByText(/looks like a typo/i),
    ).toBeInTheDocument();

    expect(
      screen.getByRole("button", {
        name: /create account/i,
      }),
    ).toBeDisabled();
  });

  it("blocks disposable email domains", async () => {
    render(
      <MemoryRouter>
        <Register />
      </MemoryRouter>,
    );

    fireEvent.change(screen.getByPlaceholderText(/your full name/i), {
      target: {
        value: "Test User",
      },
    });

    fireEvent.change(screen.getByPlaceholderText(/you@example.com/i), {
      target: {
        value: "someone@mailinator.com",
      },
    });

    fireEvent.change(screen.getByPlaceholderText(/create a password/i), {
      target: {
        value: "password123",
      },
    });

    expect(
      await screen.findByText(/temporary email addresses are not allowed/i),
    ).toBeInTheDocument();

    expect(
      screen.getByRole("button", {
        name: /create account/i,
      }),
    ).toBeDisabled();
  });

  it("clears the typo warning and enables create account after correction", async () => {
    render(
      <MemoryRouter>
        <Register />
      </MemoryRouter>,
    );

    fireEvent.change(screen.getByPlaceholderText(/your full name/i), {
      target: {
        value: "Test User",
      },
    });

    const emailInput = screen.getByPlaceholderText(/you@example.com/i);

    fireEvent.change(emailInput, {
      target: {
        value: "test@gmial.com",
      },
    });

    fireEvent.change(screen.getByPlaceholderText(/create a password/i), {
      target: {
        value: "password123",
      },
    });

    await screen.findByText(/looks like a typo/i);

    fireEvent.change(emailInput, {
      target: {
        value: "test@gmail.com",
      },
    });

    expect(
      screen.queryByText(/looks like a typo/i),
    ).not.toBeInTheDocument();

    await waitFor(() => {
      expect(
        screen.getByRole("button", {
          name: /create account/i,
        }),
      ).not.toBeDisabled();
    });
  });
});
