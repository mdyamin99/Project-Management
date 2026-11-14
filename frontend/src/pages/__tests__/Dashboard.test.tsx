import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockApi, mockLogout } = vi.hoisted(() => ({
  mockApi: vi.fn(),
  mockLogout: vi.fn(),
}));

vi.stubGlobal(
  "matchMedia",
  vi.fn().mockImplementation((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })),
);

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
    logout: mockLogout,
    accounts: [],
    switchAccount: vi.fn(),
  }),
}));

vi.mock("react-hot-toast", () => ({
  default: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

import Dashboard from "../Dashboard";

const summary = {
  stats: {
    projects: 8,
    tasks: 42,
    completed: 27,
    teamMembers: 12,
  },
  progress: {
    percent: 64,
    completed: 27,
    total: 42,
  },
  activities: [
    {
      title: "Task completed",
      description: "Finished the dashboard UI",
      at: new Date().toISOString(),
    },
  ],
};

function renderDashboard() {
  return render(
    <MemoryRouter>
      <Dashboard />
    </MemoryRouter>,
  );
}

describe("Dashboard page", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockApi.mockImplementation(async (endpoint: string) => {
      if (endpoint === "/dashboard/summary") {
        return {
          success: true,
          message: "Summary retrieved successfully",
          data: summary,
        };
      }

      if (endpoint === "/notifications") {
        return {
          success: true,
          message: "Notifications retrieved successfully",
          data: {
            notifications: [],
            unreadCount: 0,
          },
        };
      }

      return {
        success: true,
        message: "Success",
        data: null,
      };
    });
  });

  it("renders dashboard content", async () => {
    renderDashboard();

    expect(screen.getByText("ProjectFlow")).toBeInTheDocument();

    expect(screen.getByText("Test User")).toBeInTheDocument();

    expect(screen.getByText("Good to see you,")).toBeInTheDocument();

    expect(screen.getByText("Task Progress")).toBeInTheDocument();

    expect(await screen.findByText("Recent Activity")).toBeInTheDocument();
  });

  it("renders dashboard navigation links", () => {
    renderDashboard();

    expect(
      screen.getByRole("link", {
        name: /dashboard/i,
      }),
    ).toBeInTheDocument();

    expect(
      screen.getByRole("link", {
        name: /^projects$/i,
      }),
    ).toBeInTheDocument();

    expect(
      screen.getByRole("link", {
        name: /^tasks$/i,
      }),
    ).toBeInTheDocument();

    expect(
      screen.getByRole("link", {
        name: /profile/i,
      }),
    ).toBeInTheDocument();
  });

  it("renders dashboard statistics from the summary API", async () => {
    renderDashboard();

    await waitFor(() => {
      expect(mockApi).toHaveBeenCalledWith("/dashboard/summary", {
        token: "test-token",
      });
    });

    expect(screen.getAllByText("Projects").length).toBeGreaterThan(0);

    expect(screen.getAllByText("Tasks").length).toBeGreaterThan(0);

    expect(screen.getByText("Completed")).toBeInTheDocument();

    expect(screen.getByText("Team Members")).toBeInTheDocument();

    expect(await screen.findByText("8")).toBeInTheDocument();
    expect(await screen.findByText("42")).toBeInTheDocument();
    expect(await screen.findByText("27")).toBeInTheDocument();
    expect(await screen.findByText("12")).toBeInTheDocument();
  });

  it("shows an error message when the summary request fails", async () => {
    mockApi.mockImplementation(async (endpoint: string) => {
      if (endpoint === "/dashboard/summary") {
        throw new Error("Network down");
      }

      return {
        success: true,
        message: "Success",
        data: {
          notifications: [],
          unreadCount: 0,
        },
      };
    });

    renderDashboard();

    expect(
      await screen.findByText(/Network down — check that your backend/),
    ).toBeInTheDocument();
  });

  it("calls logout from the account menu confirm flow", async () => {
    renderDashboard();

    fireEvent.click(
      screen.getByRole("button", {
        name: /test user/i,
      }),
    );

    expect(screen.getByText("Accounts")).toBeInTheDocument();

    expect(screen.getByText("No saved accounts")).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", {
        name: /^logout$/i,
      }),
    );

    expect(screen.getByRole("heading", { name: /log out\?/i })).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", {
        name: /yes, log out/i,
      }),
    );

    expect(mockLogout).toHaveBeenCalledTimes(1);
  });
});
