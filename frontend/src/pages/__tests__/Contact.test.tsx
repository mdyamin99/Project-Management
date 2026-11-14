import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockApi } = vi.hoisted(() => ({ mockApi: vi.fn() }));

vi.mock("../../services/api", () => ({
  api: mockApi,
}));

vi.mock("../../contexts", () => ({
  useAuth: () => ({
    user: null,
    token: null,
    loading: false,
    login: vi.fn(),
    register: vi.fn(),
    logout: vi.fn(),
  }),
}));

vi.mock("react-hot-toast", () => ({
  default: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

import toast from "react-hot-toast";

import Contact from "../Contact";

function renderContact() {
  return render(
    <MemoryRouter initialEntries={["/contact"]}>
      <Contact />
    </MemoryRouter>,
  );
}

function fillForm(overrides?: { message?: string }) {
  fireEvent.change(screen.getByPlaceholderText("Jane Doe"), {
    target: { value: "Jane Doe" },
  });

  fireEvent.change(screen.getByPlaceholderText("jane@company.com"), {
    target: { value: "jane@company.com" },
  });

  fireEvent.change(screen.getByPlaceholderText("How can we help?"), {
    target: { value: "Pricing question" },
  });

  fireEvent.change(
    screen.getByPlaceholderText("Tell us a little about what you need..."),
    {
      target: {
        value: overrides?.message ?? "We would like to know more about plans.",
      },
    },
  );
}

describe("Contact page", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockApi.mockResolvedValue({ success: true, message: "Message received" });
  });

  it("renders the contact page with the form", () => {
    renderContact();

    expect(
      screen.getByRole("heading", {
        level: 1,
        name: /let's talk about your projects\./i,
      }),
    ).toBeInTheDocument();

    expect(screen.getByText("Send a message")).toBeInTheDocument();

    expect(screen.getByPlaceholderText("Jane Doe")).toBeInTheDocument();

    expect(
      screen.getByPlaceholderText("jane@company.com"),
    ).toBeInTheDocument();

    expect(
      screen.getByPlaceholderText("How can we help?"),
    ).toBeInTheDocument();

    expect(
      screen.getByPlaceholderText("Tell us a little about what you need..."),
    ).toBeInTheDocument();

    expect(
      screen.getByRole("button", { name: /send message/i }),
    ).toBeInTheDocument();
  });

  it("shows validation errors when submitting an empty form", () => {
    renderContact();

    fireEvent.click(screen.getByRole("button", { name: /send message/i }));

    expect(screen.getByText("Please enter your name.")).toBeInTheDocument();

    expect(
      screen.getByText("Please enter a valid email address."),
    ).toBeInTheDocument();

    expect(screen.getByText("Please add a subject.")).toBeInTheDocument();

    expect(
      screen.getByText("Message should be at least 10 characters."),
    ).toBeInTheDocument();

    expect(mockApi).not.toHaveBeenCalled();
  });

  it("clears a field error as soon as the field is edited", () => {
    renderContact();

    fireEvent.click(screen.getByRole("button", { name: /send message/i }));

    expect(screen.getByText("Please enter your name.")).toBeInTheDocument();

    fireEvent.change(screen.getByPlaceholderText("Jane Doe"), {
      target: { value: "Jane" },
    });

    expect(
      screen.queryByText("Please enter your name."),
    ).not.toBeInTheDocument();
  });

  it("validates the message length", () => {
    renderContact();

    fillForm({ message: "Short" });

    fireEvent.click(screen.getByRole("button", { name: /send message/i }));

    expect(
      screen.getByText("Message should be at least 10 characters."),
    ).toBeInTheDocument();

    expect(toast.success).not.toHaveBeenCalled();
  });

  it("shows the success state after a valid submit", async () => {
    renderContact();

    fillForm();

    fireEvent.click(screen.getByRole("button", { name: /send message/i }));

    expect(
      await screen.findByText(/thanks, jane!/i, {}, { timeout: 3000 }),
    ).toBeInTheDocument();

    expect(
      screen.getByText(/your message is on its way/i),
    ).toBeInTheDocument();

    expect(toast.success).toHaveBeenCalledWith(
      "Message sent — we'll get back to you soon!",
    );

    expect(mockApi).toHaveBeenCalledWith("/contact", {
      method: "POST",
      body: JSON.stringify({
        name: "Jane Doe",
        email: "jane@company.com",
        subject: "Pricing question",
        message: "We would like to know more about plans.",
      }),
    });

    fireEvent.click(
      screen.getByRole("button", { name: /send another message/i }),
    );

    expect(screen.getByText("Send a message")).toBeInTheDocument();
  });

  it("shows an error toast and stays on the form when the request fails", async () => {
    mockApi.mockRejectedValue(
      new Error("Too many contact requests, please try again later"),
    );

    renderContact();

    fillForm();

    fireEvent.click(screen.getByRole("button", { name: /send message/i }));

    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith(
        "Too many contact requests, please try again later",
      );
    });

    expect(toast.success).not.toHaveBeenCalled();

    expect(screen.getByText("Send a message")).toBeInTheDocument();

    expect(screen.queryByText(/thanks, jane!/i)).not.toBeInTheDocument();

    expect(
      screen.getByRole("button", { name: /send message/i }),
    ).toBeEnabled();
  });
});
