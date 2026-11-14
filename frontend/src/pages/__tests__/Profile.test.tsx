import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockApi, mockUpdateUser } = vi.hoisted(() => ({
  mockApi: vi.fn(),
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
      avatarUrl: null,
    },
    token: "test-token",
    loading: false,
    login: vi.fn(),
    register: vi.fn(),
    logout: vi.fn(),
    updateUser: mockUpdateUser,
  }),
}));

vi.mock("react-hot-toast", () => ({
  default: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

import toast from "react-hot-toast";

import Profile from "../Profile";

function renderProfile() {
  return render(
    <MemoryRouter initialEntries={["/profile"]}>
      <Profile />
    </MemoryRouter>,
  );
}

function openEditModal() {
  fireEvent.click(screen.getByRole("button", { name: /^edit$/i }));
}

describe("Profile page", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockApi.mockResolvedValue({
      success: true,
      message: "Profile updated",
      data: {
        user: {
          id: "user-1",
          name: "Updated User",
          email: "test@example.com",
        },
      },
    });
  });

  it("renders the profile page with user info", () => {
    renderProfile();

    expect(
      screen.getByRole("heading", { level: 1, name: /profile/i }),
    ).toBeInTheDocument();

    expect(screen.getByText("Test User")).toBeInTheDocument();

    expect(screen.getByText("test@example.com")).toBeInTheDocument();

    expect(screen.getAllByText("Personal details").length).toBeGreaterThan(0);

    expect(
      screen.getByRole("link", { name: /dashboard/i }),
    ).toHaveAttribute("href", "/dashboard");
  });

  it("opens and closes the edit modal", () => {
    renderProfile();

    openEditModal();

    expect(
      screen.getByRole("heading", { name: /edit personal details/i }),
    ).toBeInTheDocument();

    expect(screen.getByPlaceholderText("Your name")).toHaveValue("Test User");

    expect(screen.getByDisplayValue("test@example.com")).toBeDisabled();

    fireEvent.click(screen.getByRole("button", { name: /^cancel$/i }));

    expect(
      screen.queryByRole("heading", { name: /edit personal details/i }),
    ).not.toBeInTheDocument();
  });

  it("saves the updated display name", async () => {
    renderProfile();

    openEditModal();

    fireEvent.change(screen.getByPlaceholderText("Your name"), {
      target: { value: "Updated User" },
    });

    fireEvent.click(screen.getByRole("button", { name: /^save$/i }));

    await waitFor(() => {
      expect(mockApi).toHaveBeenCalledWith("/auth/me", {
        method: "PATCH",
        token: "test-token",
        body: JSON.stringify({ name: "Updated User" }),
      });
    });

    expect(mockUpdateUser).toHaveBeenCalledWith(
      expect.objectContaining({ name: "Updated User" }),
    );

    expect(toast.success).toHaveBeenCalledWith("Profile updated");

    await waitFor(() => {
      expect(
        screen.queryByRole("heading", { name: /edit personal details/i }),
      ).not.toBeInTheDocument();
    });
  });

  it("rejects a name shorter than 2 characters", async () => {
    renderProfile();

    openEditModal();

    fireEvent.change(screen.getByPlaceholderText("Your name"), {
      target: { value: "A" },
    });

    fireEvent.click(screen.getByRole("button", { name: /^save$/i }));

    expect(toast.error).toHaveBeenCalledWith(
      "Name must be at least 2 characters.",
    );

    expect(mockApi).not.toHaveBeenCalled();

    expect(
      screen.getByRole("heading", { name: /edit personal details/i }),
    ).toBeInTheDocument();
  });

  it("shows an error toast when the update request fails", async () => {
    mockApi.mockRejectedValue(new Error("Server error"));

    renderProfile();

    openEditModal();

    fireEvent.change(screen.getByPlaceholderText("Your name"), {
      target: { value: "Updated User" },
    });

    fireEvent.click(screen.getByRole("button", { name: /^save$/i }));

    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith("Server error");
    });

    expect(mockUpdateUser).not.toHaveBeenCalled();
  });
});
