import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";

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

import Home from "../Home";

function renderHome() {
  return render(
    <MemoryRouter initialEntries={["/"]}>
      <Home />
    </MemoryRouter>,
  );
}

describe("Home page", () => {
  it("renders the hero heading and tagline", () => {
    renderHome();

    expect(
      screen.getByRole("heading", {
        level: 1,
        name: /plan smarter\. ship faster\./i,
      }),
    ).toBeInTheDocument();

    expect(
      screen.getByText("Project management, simplified"),
    ).toBeInTheDocument();

    expect(
      screen.getByText(/nothing slips through the cracks/i),
    ).toBeInTheDocument();
  });

  it("links to the about and contact pages from the navbar and footer", () => {
    renderHome();

    const aboutLinks = screen.getAllByRole("link", { name: "About us" });

    expect(aboutLinks.length).toBeGreaterThan(0);

    aboutLinks.forEach((link) => {
      expect(link).toHaveAttribute("href", "/about");
    });

    const contactLinks = screen.getAllByRole("link", { name: "Contact us" });

    expect(contactLinks.length).toBeGreaterThan(0);

    contactLinks.forEach((link) => {
      expect(link).toHaveAttribute("href", "/contact");
    });

    expect(
      screen.getAllByRole("link", { name: /get started free/i }).length,
    ).toBeGreaterThan(0);

    expect(
      screen.getAllByRole("link", { name: /^sign in$/i }).length,
    ).toBeGreaterThan(0);
  });

  it("renders the feature sections", () => {
    renderHome();

    expect(
      screen.getByRole("heading", {
        name: /detailed planning and execution/i,
      }),
    ).toBeInTheDocument();

    expect(
      screen.getByRole("heading", {
        name: /plan in the office/i,
      }),
    ).toBeInTheDocument();

    expect(
      screen.getByRole("heading", {
        name: /secure collaboration/i,
      }),
    ).toBeInTheDocument();

    expect(
      screen.getByRole("heading", {
        name: /ready to bring your projects/i,
      }),
    ).toBeInTheDocument();
  });

  it("renders the footer with company info", () => {
    renderHome();

    expect(screen.getByText(/all rights reserved/i)).toBeInTheDocument();

    expect(
      screen.getByText(/built for teams that plan clearly/i),
    ).toBeInTheDocument();

    expect(
      screen.getByRole("button", { name: /back to top/i }),
    ).toBeInTheDocument();

    expect(screen.getByText("hello@projectflow.app")).toBeInTheDocument();
  });

  it("renders the mock product previews with realistic content", () => {
    renderHome();

    expect(screen.getByText("Gather requirements")).toBeInTheDocument();

    expect(screen.getByText("Launch checklist")).toBeInTheDocument();

    expect(screen.getByText("Discovery")).toBeInTheDocument();

    expect(screen.getByText("Jennifer C.")).toBeInTheDocument();

    expect(
      screen.getByText(/Database is live — moving to the next task/),
    ).toBeInTheDocument();
  });
});
