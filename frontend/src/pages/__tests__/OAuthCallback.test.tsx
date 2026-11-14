import { render, screen, waitFor } from "@testing-library/react";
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

import OAuthCallback from "../OAuthCallback";

function setHash(hash: string) {
  window.location.hash = hash;
}

function renderOAuthCallback() {
  return render(
    <MemoryRouter initialEntries={["/auth/callback"]}>
      <OAuthCallback />
    </MemoryRouter>,
  );
}

describe("OAuthCallback page", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    setHash("");
  });

  it("renders the signing-in state", () => {
    renderOAuthCallback();

    expect(screen.getByText("Signing you in...")).toBeInTheDocument();
  });

  it("redirects to login with an error when no token is present", async () => {
    renderOAuthCallback();

    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith(
        "OAuth failed. Please try again.",
      );
    });

    expect(mockNavigate).toHaveBeenCalledWith("/login", { replace: true });

    expect(mockApi).not.toHaveBeenCalled();
  });

  it("stores the token and fetches the user when a token is present", async () => {
    mockApi.mockResolvedValue({
      success: true,
      message: "OK",
      data: {
        user: {
          id: "user-1",
          name: "Test User",
          email: "test@example.com",
        },
      },
    });

    setHash("#accessToken=test-oauth-token");

    renderOAuthCallback();

    await waitFor(() => {
      expect(mockApi).toHaveBeenCalledWith("/auth/me", {
        method: "GET",
        token: "test-oauth-token",
      });
    });

    expect(localStorage.getItem("accessToken")).toBe("test-oauth-token");

    await waitFor(() => {
      expect(localStorage.getItem("user")).toContain("test@example.com");
    });

    expect(toast.error).not.toHaveBeenCalled();
  });

  it("clears storage and shows an error when the user request fails", async () => {
    localStorage.setItem("accessToken", "stale-token");
    localStorage.setItem("user", "stale-user");

    mockApi.mockRejectedValue(new Error("Token expired"));

    setHash("#accessToken=test-oauth-token");

    renderOAuthCallback();

    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith("Token expired");
    });

    expect(localStorage.getItem("accessToken")).toBeNull();

    expect(localStorage.getItem("user")).toBeNull();

    expect(mockNavigate).toHaveBeenCalledWith("/login", { replace: true });
  });
});
