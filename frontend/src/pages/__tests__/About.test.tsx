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

import About from "../About";

function renderAbout() {
  return render(
    <MemoryRouter initialEntries={["/about"]}>
      <About />
    </MemoryRouter>,
  );
}

describe("About page", () => {
  it("renders the about hero heading", () => {
    renderAbout();

    expect(
      screen.getByRole("heading", {
        level: 1,
        name: /we're building the calmest way to manage projects\./i,
      }),
    ).toBeInTheDocument();

    expect(screen.getAllByText("About us").length).toBeGreaterThan(0);

    expect(screen.getByText(/project tools were either too heavy/i)).toBeInTheDocument();
  });

  it("renders the values section", () => {
    renderAbout();

    expect(
      screen.getByRole("heading", { name: /what we believe/i }),
    ).toBeInTheDocument();

    expect(screen.getByText("Transparency")).toBeInTheDocument();

    expect(screen.getByText("Collaboration")).toBeInTheDocument();

    expect(screen.getByText("Security")).toBeInTheDocument();

    expect(screen.getByText("Focus")).toBeInTheDocument();
  });

  it("renders stats and the how-it-works steps", () => {
    renderAbout();

    expect(screen.getByText("10k+")).toBeInTheDocument();

    expect(screen.getByText("2.5k")).toBeInTheDocument();

    expect(screen.getByText("40+")).toBeInTheDocument();

    expect(screen.getByText("99.9%")).toBeInTheDocument();

    expect(
      screen.getByRole("heading", { name: /how projectflow works/i }),
    ).toBeInTheDocument();

    expect(
      screen.getByRole("heading", { name: /^plan$/i }),
    ).toBeInTheDocument();

    expect(
      screen.getByRole("heading", { name: /^assign$/i }),
    ).toBeInTheDocument();

    expect(
      screen.getByRole("heading", { name: /^deliver$/i }),
    ).toBeInTheDocument();
  });

  it("renders the team section", () => {
    renderAbout();

    expect(
      screen.getByRole("heading", {
        name: /the people behind projectflow/i,
      }),
    ).toBeInTheDocument();

    expect(screen.getByText("Sadia Rahman")).toBeInTheDocument();

    expect(screen.getByText("Tanvir Hasan")).toBeInTheDocument();

    expect(screen.getByText("Nusrat Jahan")).toBeInTheDocument();

    expect(screen.getByText("Imran Kabir")).toBeInTheDocument();
  });

  it("links to register and contact from the CTA", () => {
    renderAbout();

    const registerLinks = screen.getAllByRole("link", {
      name: /get started free/i,
    });

    expect(registerLinks.length).toBeGreaterThan(0);

    registerLinks.forEach((link) => {
      expect(link).toHaveAttribute("href", "/register");
    });

    const contactLink = screen.getAllByRole("link", { name: "Contact us" })[0];

    expect(contactLink).toHaveAttribute("href", "/contact");
  });
});
