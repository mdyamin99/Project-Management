import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockApi, mockLogout } = vi.hoisted(() => ({
  mockApi: vi.fn(),
  mockLogout: vi.fn(),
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
    logout: mockLogout,
  }),
}));

vi.mock("react-hot-toast", () => ({
  default: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

import toast from "react-hot-toast";

import Settings from "../Settings";

function renderSettings() {
  return render(
    <MemoryRouter initialEntries={["/settings"]}>
      <Settings />
    </MemoryRouter>,
  );
}

describe("Settings page", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    mockApi.mockResolvedValue({
      success: true,
      message: "Success",
      data: { user: {} },
    });
  });

  it("renders the settings page with toggle switches", () => {
    renderSettings();

    expect(
      screen.getByRole("heading", { level: 1, name: /settings/i }),
    ).toBeInTheDocument();

    expect(screen.getByText("Notifications")).toBeInTheDocument();

    expect(screen.getByText("Appearance")).toBeInTheDocument();

    expect(screen.getByText("Security")).toBeInTheDocument();

    const pushSwitch = screen.getByRole("switch", {
      name: "Push notifications",
    });

    expect(pushSwitch).toHaveAttribute("aria-checked", "true");

    expect(
      screen.getByRole("switch", { name: "Email updates" }),
    ).toHaveAttribute("aria-checked", "true");

    expect(
      screen.getByRole("switch", { name: "Dark mode" }),
    ).toHaveAttribute("aria-checked", "true");

    expect(
      screen.getByRole("switch", { name: "Compact mode" }),
    ).toHaveAttribute("aria-checked", "false");
  });

  it("toggles dark mode without remounting the switch", () => {
    renderSettings();

    const darkModeSwitch = screen.getByRole("switch", { name: "Dark mode" });

    expect(darkModeSwitch).toHaveAttribute("aria-checked", "true");

    fireEvent.click(darkModeSwitch);

    expect(screen.getByRole("switch", { name: "Dark mode" })).toBe(
      darkModeSwitch,
    );

    expect(darkModeSwitch).toHaveAttribute("aria-checked", "false");

    expect(toast.success).toHaveBeenCalledWith("Dark mode disabled");

    const saved = JSON.parse(localStorage.getItem("pf_settings") ?? "{}");

    expect(saved.darkMode).toBe(false);
  });

  it("syncs notification toggles to the API", async () => {
    renderSettings();

    fireEvent.click(
      screen.getByRole("switch", { name: "Push notifications" }),
    );

    await waitFor(() => {
      expect(mockApi).toHaveBeenCalledWith("/notifications/preferences", {
        method: "PATCH",
        token: "test-token",
        body: JSON.stringify({
          pushNotifications: false,
          emailUpdates: true,
        }),
      });
    });

    expect(toast.success).toHaveBeenCalledWith("Push notifications disabled");
  });

  it("loads notification preferences from the API on mount", async () => {
    mockApi.mockResolvedValue({
      success: true,
      message: "Success",
      data: {
        user: {
          preferences: {
            pushNotifications: false,
            emailUpdates: false,
          },
        },
      },
    });

    renderSettings();

    await waitFor(() => {
      expect(mockApi).toHaveBeenCalledWith("/auth/me", {
        method: "GET",
        token: "test-token",
      });
    });

    await waitFor(() => {
      expect(
        screen.getByRole("switch", { name: "Push notifications" }),
      ).toHaveAttribute("aria-checked", "false");
    });

    expect(
      screen.getByRole("switch", { name: "Email updates" }),
    ).toHaveAttribute("aria-checked", "false");
  });

  it("saves preferences and shows a success toast", async () => {
    renderSettings();

    fireEvent.click(
      screen.getByRole("button", { name: /save preferences/i }),
    );

    await waitFor(
      () => {
        expect(toast.success).toHaveBeenCalledWith(
          "Settings saved successfully",
        );
      },
      { timeout: 3000 },
    );
  });

  it("confirms before logging out", async () => {
    renderSettings();

    fireEvent.click(screen.getByRole("button", { name: /^logout$/i }));

    expect(
      screen.getByRole("heading", { name: /log out\?/i }),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /^cancel$/i }));

    expect(
      screen.queryByRole("heading", { name: /log out\?/i }),
    ).not.toBeInTheDocument();

    expect(mockLogout).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: /^logout$/i }));

    fireEvent.click(
      screen.getByRole("button", { name: /yes, log out/i }),
    );

    expect(mockLogout).toHaveBeenCalledTimes(1);
  });
});
