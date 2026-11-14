import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";

const { mockNavigate } = vi.hoisted(() => ({
  mockNavigate: vi.fn(),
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

import NotFound from "../NotFound";

function renderNotFound() {
  return render(
    <MemoryRouter initialEntries={["/nope"]}>
      <NotFound />
    </MemoryRouter>,
  );
}

describe("NotFound page", () => {
  it("renders the 404 page", () => {
    renderNotFound();

    expect(screen.getByText("404")).toBeInTheDocument();

    expect(screen.getByText("PAGE NOT FOUND")).toBeInTheDocument();

    expect(
      screen.getByRole("heading", {
        name: /looks like you took a wrong turn\./i,
      }),
    ).toBeInTheDocument();
  });

  it("explains that the page does not exist", () => {
    renderNotFound();

    expect(
      screen.getByText(/the page you're looking for doesn't exist/i),
    ).toBeInTheDocument();

    expect(
      screen.getByText("ProjectFlow workspace"),
    ).toBeInTheDocument();
  });

  it("links back to the dashboard", () => {
    renderNotFound();

    const dashboardLink = screen.getByRole("link", {
      name: /back to dashboard/i,
    });

    expect(dashboardLink).toHaveAttribute("href", "/dashboard");
  });

  it("goes back in history when Go Back is clicked", () => {
    renderNotFound();

    fireEvent.click(
      screen.getByRole("button", { name: /go back/i }),
    );

    expect(mockNavigate).toHaveBeenCalledWith(-1);
  });
});
