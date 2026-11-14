import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockApi, mockNavigate, mockUpdateUser } = vi.hoisted(() => ({
  mockApi: vi.fn(),
  mockNavigate: vi.fn(),
  mockUpdateUser: vi.fn(),
}));

vi.mock("../../services/api", () => ({
  api: mockApi,
}));

vi.mock("../../contexts", () => ({
  useAuth: () => ({
    user: {
      id: "user-1",
      name: "Test User",
      email: "test@example.com",
    },
    token: "test-token",
    loading: false,
    login: vi.fn(),
    register: vi.fn(),
    logout: vi.fn(),
    updateUser: mockUpdateUser,
  }),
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

import VerifyEmail from "../VerifyEmail";

function renderVerifyEmail() {
  return render(
    <MemoryRouter initialEntries={["/verify-email"]}>
      <VerifyEmail />
    </MemoryRouter>,
  );
}

describe("VerifyEmail page", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders the verification form", () => {
    renderVerifyEmail();

    expect(
      screen.getByRole("heading", { name: /verify your email/i }),
    ).toBeInTheDocument();

    expect(screen.getByText("test@example.com")).toBeInTheDocument();

    expect(screen.getByPlaceholderText("Enter code")).toBeInTheDocument();

    expect(screen.getByRole("button", { name: /^verify$/i })).toBeInTheDocument();
  });

  it("starts the resend cooldown", () => {
    renderVerifyEmail();

    const resendButton = screen.getByRole("button", {
      name: /resend code/i,
    });

    expect(resendButton).toBeDisabled();

    expect(resendButton).toHaveTextContent("Resend code in 1:00");
  });

  it("does not call the API without a code", async () => {
    renderVerifyEmail();

    fireEvent.click(screen.getByRole("button", { name: /^verify$/i }));

    expect(toast.error).toHaveBeenCalledWith("Enter verification code");

    expect(mockApi).not.toHaveBeenCalled();
  });

  it("verifies the email and navigates to the dashboard", async () => {
    mockApi.mockResolvedValue({
      success: true,
      message: "Email verified successfully",
      data: {
        user: {
          id: "user-1",
          name: "Test User",
          email: "test@example.com",
          isEmailVerified: true,
        },
        isEmailVerified: true,
      },
    });

    renderVerifyEmail();

    fireEvent.change(screen.getByPlaceholderText("Enter code"), {
      target: { value: "123456" },
    });

    fireEvent.click(screen.getByRole("button", { name: /^verify$/i }));

    await waitFor(() => {
      expect(mockApi).toHaveBeenCalledWith("/auth/verify-email", {
        method: "POST",
        token: "test-token",
        body: JSON.stringify({ code: "123456" }),
      });
    });

    expect(mockUpdateUser).toHaveBeenCalledWith(
      expect.objectContaining({
        id: "user-1",
        isEmailVerified: true,
      }),
    );

    expect(toast.success).toHaveBeenCalledWith("Email verified successfully");

    expect(mockNavigate).toHaveBeenCalledWith("/dashboard", {
      replace: true,
    });
  });

  it("shows an error toast when verification fails", async () => {
    mockApi.mockRejectedValue(new Error("Invalid verification code"));

    renderVerifyEmail();

    fireEvent.change(screen.getByPlaceholderText("Enter code"), {
      target: { value: "000000" },
    });

    fireEvent.click(screen.getByRole("button", { name: /^verify$/i }));

    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith("Invalid verification code");
    });

    expect(mockNavigate).not.toHaveBeenCalled();
  });
});
