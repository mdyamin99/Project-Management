import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockApi } = vi.hoisted(() => ({ mockApi: vi.fn() }));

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
  }),
}));

import NotificationBell from "../NotificationBell";

const validItem = {
  _id: "n1",
  title: "Task created",
  message: "A new task was created",
  type: "TASK_CREATED",
  read: false,
  createdAt: new Date().toISOString(),
};

describe("NotificationBell", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    vi.stubGlobal("matchMedia", (query: string) => ({
      matches: true,
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }));
  });

  it("renders the bell with an unread badge and opens the panel", async () => {
    mockApi.mockResolvedValue({
      success: true,
      data: { notifications: [validItem], unreadCount: 1 },
    });

    render(<NotificationBell />);

    expect(await screen.findByText("1")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Notifications" }));

    expect(await screen.findByText("Task created")).toBeInTheDocument();

    expect(
      screen.getByRole("dialog", { name: "Notifications" }),
    ).toBeInTheDocument();
  });

  it("shows the empty state for a valid empty response", async () => {
    mockApi.mockResolvedValue({
      success: true,
      data: { notifications: [], unreadCount: 0 },
    });

    render(<NotificationBell />);

    fireEvent.click(screen.getByRole("button", { name: "Notifications" }));

    expect(
      await screen.findByText("No notifications yet"),
    ).toBeInTheDocument();
  });

  it("does not crash when the response has no data", async () => {
    mockApi.mockResolvedValue({ success: true });

    render(<NotificationBell />);

    const bellButton = await screen.findByRole("button", {
      name: "Notifications",
    });

    fireEvent.click(bellButton);

    expect(
      await screen.findByText("No notifications yet"),
    ).toBeInTheDocument();
  });

  it("does not crash when notifications is not an array", async () => {
    mockApi.mockResolvedValue({
      success: true,
      data: { notifications: null, unreadCount: "3" },
    });

    render(<NotificationBell />);

    fireEvent.click(
      await screen.findByRole("button", { name: "Notifications" }),
    );

    expect(
      await screen.findByText("No notifications yet"),
    ).toBeInTheDocument();
  });
});
