import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import Projects from "../Projects";
import { api } from "../../services/api";

vi.mock("../../services/api", () => ({
  api: vi.fn(),
}));

const mockApi = vi.mocked(api);

const mockUser = {
  id: "user-1",
  name: "Test User",
  email: "test@example.com",
};

vi.mock("../../contexts", () => ({
  useAuth: () => ({
    user: mockUser,
    token: "test-token",
    loading: false,
    login: vi.fn(),
    register: vi.fn(),
    logout: vi.fn(),
  }),
}));

const project = {
  _id: "project-1",
  name: "Website Redesign",
  description: "Redesign the company website",
  owner: {
    _id: "user-1",
    name: "Test User",
    email: "test@example.com",
  },
  members: [
    {
      _id: "user-1",
      name: "Test User",
      email: "test@example.com",
    },
  ],
  createdAt: "2026-01-01",
  updatedAt: "2026-01-01",
};

const secondProject = {
  ...project,
  _id: "project-2",
  name: "Mobile App",
  description: "Mobile application",
};

describe("Projects page", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    mockApi.mockImplementation(async (endpoint) => {
      if (endpoint === "/projects") {
        return {
          success: true,
          message: "Projects retrieved successfully",
          data: [project],
        };
      }

      return {
        success: true,
        message: "Success",
        data: [],
      };
    });
  });

  it("renders projects page and loaded project", async () => {
    render(
      <MemoryRouter>
        <Projects />
      </MemoryRouter>,
    );

    expect(
      screen.getByRole("heading", {
        name: /^projects$/i,
      }),
    ).toBeInTheDocument();

    expect(
      screen.getByText(/create and manage your project workspace/i),
    ).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText("Website Redesign")).toBeInTheDocument();
    });

    expect(
      screen.getByText("Redesign the company website"),
    ).toBeInTheDocument();

    expect(screen.getByText("1 members")).toBeInTheDocument();
  });

  it("fetches projects with authenticated token", async () => {
    render(
      <MemoryRouter>
        <Projects />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(mockApi).toHaveBeenCalledWith("/projects", {
        method: "GET",
        token: "test-token",
      });
    });
  });

  it("opens create project modal", async () => {
    render(
      <MemoryRouter>
        <Projects />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText("Website Redesign")).toBeInTheDocument();
    });

    fireEvent.click(
      screen.getByRole("button", {
        name: /new project/i,
      }),
    );

    expect(
      screen.getByRole("heading", {
        name: /create project/i,
      }),
    ).toBeInTheDocument();

    expect(screen.getByLabelText(/project name/i)).toBeInTheDocument();

    expect(screen.getByLabelText(/description/i)).toBeInTheDocument();
  });

  it("keeps create project button disabled until valid name is entered", async () => {
    render(
      <MemoryRouter>
        <Projects />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText("Website Redesign")).toBeInTheDocument();
    });

    fireEvent.click(
      screen.getByRole("button", {
        name: /new project/i,
      }),
    );

    const createButtons = screen.getAllByRole("button", {
      name: /create project/i,
    });

    const createButton = createButtons[createButtons.length - 1];

    expect(createButton).toBeDisabled();

    fireEvent.change(screen.getByLabelText(/project name/i), {
      target: {
        value: "New Project",
      },
    });

    await waitFor(() => {
      expect(createButton).not.toBeDisabled();
    });
  });

  it("creates a project with entered data", async () => {
    mockApi.mockImplementation(async (endpoint, options) => {
      if (endpoint === "/projects" && options?.method === "POST") {
        return {
          success: true,
          message: "Project created successfully",
          data: {
            ...project,
            _id: "project-2",
            name: "New Project",
            description: "New project description",
          },
        };
      }

      if (endpoint === "/projects") {
        return {
          success: true,
          message: "Projects retrieved successfully",
          data: [],
        };
      }

      return {
        success: true,
        message: "Success",
        data: [],
      };
    });

    render(
      <MemoryRouter>
        <Projects />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText("No projects yet")).toBeInTheDocument();
    });

    fireEvent.click(
      screen.getByRole("button", {
        name: /create project/i,
      }),
    );

    fireEvent.change(screen.getByLabelText(/project name/i), {
      target: {
        value: "New Project",
      },
    });

    fireEvent.change(screen.getByLabelText(/description/i), {
      target: {
        value: "New project description",
      },
    });

    const createButtons = screen.getAllByRole("button", {
      name: /create project/i,
    });

    const createButton = createButtons[createButtons.length - 1];

    await waitFor(() => {
      expect(createButton).not.toBeDisabled();
    });

    fireEvent.click(createButton);

    await waitFor(() => {
      expect(mockApi).toHaveBeenCalledWith(
        "/projects",
        expect.objectContaining({
          method: "POST",
          token: "test-token",
          body: JSON.stringify({
            name: "New Project",
            description: "New project description",
          }),
        }),
      );
    });

    await waitFor(() => {
      expect(
        screen.queryByRole("heading", {
          name: /create project/i,
        }),
      ).not.toBeInTheDocument();
    });
  });

  it("filters projects by search text", async () => {
    mockApi.mockImplementation(async (endpoint) => {
      if (endpoint === "/projects") {
        return {
          success: true,
          message: "Projects retrieved successfully",
          data: [project, secondProject],
        };
      }

      return {
        success: true,
        message: "Success",
        data: [],
      };
    });

    render(
      <MemoryRouter>
        <Projects />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText("Website Redesign")).toBeInTheDocument();

      expect(screen.getByText("Mobile App")).toBeInTheDocument();
    });

    fireEvent.change(screen.getByPlaceholderText(/search projects/i), {
      target: {
        value: "mobile",
      },
    });

    expect(screen.getByText("Mobile App")).toBeInTheDocument();

    expect(screen.queryByText("Website Redesign")).not.toBeInTheDocument();
  });

  it("shows no projects found for unmatched search", async () => {
    render(
      <MemoryRouter>
        <Projects />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText("Website Redesign")).toBeInTheDocument();
    });

    fireEvent.change(screen.getByPlaceholderText(/search projects/i), {
      target: {
        value: "does-not-exist",
      },
    });

    expect(screen.getByText("No projects found")).toBeInTheDocument();

    expect(screen.getByText(/try another search term/i)).toBeInTheDocument();
  });

  it("deletes an owned project after confirmation", async () => {
    const confirmSpy = vi.spyOn(window, "confirm").mockReturnValue(true);

    mockApi.mockImplementation(async (endpoint, options) => {
      if (endpoint === "/projects/project-1" && options?.method === "DELETE") {
        return {
          success: true,
          message: "Project deleted successfully",
          data: undefined,
        };
      }

      if (endpoint === "/projects") {
        return {
          success: true,
          message: "Projects retrieved successfully",
          data: [project],
        };
      }

      return {
        success: true,
        message: "Success",
        data: [],
      };
    });

    render(
      <MemoryRouter>
        <Projects />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText("Website Redesign")).toBeInTheDocument();
    });

    const buttons = screen.getAllByRole("button");

    const deleteButton = buttons.find(
      (button) =>
        button.querySelector("svg") &&
        button.className.includes("text-slate-600"),
    );

    expect(deleteButton).toBeDefined();

    fireEvent.click(deleteButton!);

    await waitFor(() => {
      expect(confirmSpy).toHaveBeenCalledWith(
        "Are you sure you want to delete this project?",
      );
    });

    await waitFor(() => {
      expect(mockApi).toHaveBeenCalledWith("/projects/project-1", {
        method: "DELETE",
        token: "test-token",
      });
    });

    await waitFor(() => {
      expect(screen.queryByText("Website Redesign")).not.toBeInTheDocument();
    });

    confirmSpy.mockRestore();
  });
});
