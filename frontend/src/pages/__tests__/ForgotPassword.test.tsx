import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockApi, mockNavigate } = vi.hoisted(() => ({
  mockApi: vi.fn(),
  mockNavigate: vi.fn(),
}));

vi.mock("../../services/api", () => ({
  api: mockApi,
}));

vi.mock("react-router-dom", async () => {
  const actual =
    await vi.importActual<typeof import("react-router-dom")>(
      "react-router-dom",
    );

  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

vi.mock("react-hot-toast", () => ({
  default: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

import toast from "react-hot-toast";

import ForgotPassword from "../ForgotPassword";

function renderForgotPassword() {
  return render(
    <MemoryRouter initialEntries={["/forgot-password"]}>
      <ForgotPassword />
    </MemoryRouter>,
  );
}

describe("ForgotPassword page", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockApi.mockResolvedValue({
      success: true,
      message: "Reset code sent",
      data: null,
    });
  });

  it("renders the email step", () => {
    renderForgotPassword();

    expect(
      screen.getByRole("heading", { name: /forgot password\?/i }),
    ).toBeInTheDocument();

    expect(
      screen.getByText(/enter the email you signed up with/i),
    ).toBeInTheDocument();

    expect(screen.getByPlaceholderText("you@example.com")).toBeInTheDocument();

    expect(
      screen.getByRole("button", { name: /send code/i }),
    ).toBeInTheDocument();
  });

  it("does not call the API without an email", async () => {
    renderForgotPassword();

    fireEvent.click(screen.getByRole("button", { name: /send code/i }));

    expect(toast.error).toHaveBeenCalledWith("Enter your email address");

    expect(mockApi).not.toHaveBeenCalled();
  });

  it("requests a reset code and moves to the code step", async () => {
    renderForgotPassword();

    fireEvent.change(screen.getByPlaceholderText("you@example.com"), {
      target: { value: "  Test@Example.COM " },
    });

    fireEvent.click(screen.getByRole("button", { name: /send code/i }));

    await waitFor(() => {
      expect(mockApi).toHaveBeenCalledWith("/auth/forgot-password", {
        method: "POST",
        body: JSON.stringify({ email: "test@example.com" }),
      });
    });

    expect(
      await screen.findByRole("heading", { name: /enter reset code/i }),
    ).toBeInTheDocument();

    expect(screen.getByPlaceholderText("123456")).toBeInTheDocument();

    expect(
      screen.getByPlaceholderText("At least 8 characters"),
    ).toBeInTheDocument();

    expect(
      screen.getByPlaceholderText("Repeat new password"),
    ).toBeInTheDocument();

    expect(toast.success).toHaveBeenCalledWith("Reset code sent");
  });

  it("validates the code and passwords before resetting", async () => {
    renderForgotPassword();

    fireEvent.change(screen.getByPlaceholderText("you@example.com"), {
      target: { value: "test@example.com" },
    });

    fireEvent.click(screen.getByRole("button", { name: /send code/i }));

    await screen.findByRole("heading", { name: /enter reset code/i });

    const resetButton = screen.getByRole("button", {
      name: /reset password/i,
    });

    fireEvent.click(resetButton);

    expect(toast.error).toHaveBeenCalledWith("Enter the 6-digit code");

    fireEvent.change(screen.getByPlaceholderText("123456"), {
      target: { value: "123456" },
    });

    fireEvent.change(screen.getByPlaceholderText("At least 8 characters"), {
      target: { value: "short" },
    });

    fireEvent.click(resetButton);

    expect(toast.error).toHaveBeenCalledWith(
      "Password must be at least 8 characters",
    );

    fireEvent.change(screen.getByPlaceholderText("At least 8 characters"), {
      target: { value: "password123" },
    });

    fireEvent.change(screen.getByPlaceholderText("Repeat new password"), {
      target: { value: "password456" },
    });

    fireEvent.click(resetButton);

    expect(toast.error).toHaveBeenCalledWith("Passwords do not match");

    expect(mockApi).toHaveBeenCalledTimes(1); // only the forgot-password call
  });

  it("resets the password and navigates to login", async () => {
    renderForgotPassword();

    fireEvent.change(screen.getByPlaceholderText("you@example.com"), {
      target: { value: "test@example.com" },
    });

    fireEvent.click(screen.getByRole("button", { name: /send code/i }));

    await screen.findByRole("heading", { name: /enter reset code/i });

    fireEvent.change(screen.getByPlaceholderText("123456"), {
      target: { value: "654321" },
    });

    fireEvent.change(screen.getByPlaceholderText("At least 8 characters"), {
      target: { value: "password123" },
    });

    fireEvent.change(screen.getByPlaceholderText("Repeat new password"), {
      target: { value: "password123" },
    });

    fireEvent.click(screen.getByRole("button", { name: /reset password/i }));

    await waitFor(() => {
      expect(mockApi).toHaveBeenCalledWith("/auth/reset-password", {
        method: "POST",
        body: JSON.stringify({
          email: "test@example.com",
          code: "654321",
          password: "password123",
        }),
      });
    });

    expect(mockNavigate).toHaveBeenCalledWith("/login", { replace: true });
  });

  it("goes back to the email step via Change email", async () => {
    renderForgotPassword();

    fireEvent.change(screen.getByPlaceholderText("you@example.com"), {
      target: { value: "test@example.com" },
    });

    fireEvent.click(screen.getByRole("button", { name: /send code/i }));

    await screen.findByRole("heading", { name: /enter reset code/i });

    fireEvent.click(
      screen.getByRole("button", { name: /change email/i }),
    );

    expect(
      screen.getByRole("heading", { name: /forgot password\?/i }),
    ).toBeInTheDocument();

    expect(screen.getByPlaceholderText("you@example.com")).toHaveValue(
      "test@example.com",
    );
  });
});
