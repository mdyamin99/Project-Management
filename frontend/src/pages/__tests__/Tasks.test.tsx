import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockApi } = vi.hoisted(() => ({
  mockApi: vi.fn(),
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
    },
    token: "test-token",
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

import Tasks from "../Tasks";

const projects = [
  {
    _id: "project-1",
    name: "Project Alpha",
    description: "First project",
    owner: "user-1",
    members: [],
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  },
  {
    _id: "project-2",
    name: "Project Beta",
    description: "Second project",
    owner: "user-1",
    members: [],
    createdAt: "2026-01-02T00:00:00.000Z",
    updatedAt: "2026-01-02T00:00:00.000Z",
  },
];

const tasks = [
  {
    _id: "task-1",
    title: "Build landing page",
    description: "Create the main landing page",
    project: "project-1",
    assignedUser: {
      _id: "user-2",
      name: "Jane Doe",
      email: "jane@example.com",
    },
    status: "TODO",
    priority: "HIGH",
    dueDate: "2026-12-10T00:00:00.000Z",
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  },
  {
    _id: "task-2",
    title: "Create API tests",
    description: "Write backend API tests",
    project: "project-1",
    assignedUser: undefined,
    status: "IN_PROGRESS",
    priority: "MEDIUM",
    dueDate: undefined,
    createdAt: "2026-01-02T00:00:00.000Z",
    updatedAt: "2026-01-02T00:00:00.000Z",
  },
  {
    _id: "task-3",
    title: "Deploy application",
    description: "Deploy the application",
    project: "project-1",
    assignedUser: undefined,
    status: "DONE",
    priority: "LOW",
    dueDate: undefined,
    createdAt: "2026-01-03T00:00:00.000Z",
    updatedAt: "2026-01-03T00:00:00.000Z",
  },
];

function renderTasks() {
  return render(
    <MemoryRouter>
      <Tasks />
    </MemoryRouter>,
  );
}

function setupDefaultApi() {
  mockApi.mockImplementation(
    async (endpoint: string, options?: RequestInit) => {
      if (endpoint === "/projects") {
        return {
          success: true,
          message: "Projects retrieved successfully",
          data: projects,
        };
      }

      if (
        endpoint === "/projects/project-1/tasks" &&
        (!options?.method || options.method === "GET")
      ) {
        return {
          success: true,
          message: "Tasks retrieved successfully",
          data: tasks,
        };
      }

      if (
        endpoint === "/projects/project-2/tasks" &&
        (!options?.method || options.method === "GET")
      ) {
        return {
          success: true,
          message: "Tasks retrieved successfully",
          data: [],
        };
      }

      return {
        success: true,
        message: "Success",
        data: tasks[0],
      };
    },
  );
}

describe("Tasks page", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    setupDefaultApi();
  });

  it("renders the tasks page", async () => {
    renderTasks();

    expect(
      await screen.findByRole("heading", {
        name: /keep work moving/i,
      }),
    ).toBeInTheDocument();

    expect(
      await screen.findByText(
        "Plan, prioritize and ship every task without losing momentum.",
      ),
    ).toBeInTheDocument();

    expect(
      await screen.findByRole("button", {
        name: /new task/i,
      }),
    ).toBeInTheDocument();

    expect(
      await screen.findByDisplayValue("Project Alpha"),
    ).toBeInTheDocument();
  });

  it("loads projects and tasks with authentication", async () => {
    renderTasks();

    await waitFor(() => {
      expect(mockApi).toHaveBeenCalledWith(
        "/projects",
        expect.objectContaining({
          method: "GET",
          token: "test-token",
        }),
      );

      expect(mockApi).toHaveBeenCalledWith(
        "/projects/project-1/tasks",
        expect.objectContaining({
          method: "GET",
          token: "test-token",
        }),
      );
    });
  });

  it("renders task statistics", async () => {
    renderTasks();

    await screen.findByText("Build landing page");

    expect(screen.getByText("All Tasks")).toBeInTheDocument();

    expect(screen.getAllByText(/to\s+do/i).length).toBeGreaterThan(0);

    expect(screen.getAllByText(/in\s+progress/i).length).toBeGreaterThan(0);

    expect(screen.getAllByText(/completed/i).length).toBeGreaterThan(0);

    expect(screen.getByText("3")).toBeInTheDocument();

    const oneValues = screen.getAllByText("1");

    expect(oneValues.length).toBeGreaterThanOrEqual(3);
  });

  it("renders tasks", async () => {
    renderTasks();

    await waitFor(() => {
      expect(screen.getByText("Build landing page")).toBeInTheDocument();

      expect(screen.getByText("Create API tests")).toBeInTheDocument();

      expect(screen.getByText("Deploy application")).toBeInTheDocument();
    });

    expect(
      screen.getByText("Create the main landing page"),
    ).toBeInTheDocument();

    expect(screen.getByText("HIGH")).toBeInTheDocument();

    expect(screen.getByText("MEDIUM")).toBeInTheDocument();

    expect(screen.getByText("LOW")).toBeInTheDocument();
  });

  it("filters tasks by search", async () => {
    const user = userEvent.setup();

    renderTasks();

    await screen.findByText("Build landing page");

    const searchInput = screen.getByPlaceholderText("Search tasks...");

    await user.type(searchInput, "landing");

    expect(screen.getByText("Build landing page")).toBeInTheDocument();

    expect(screen.queryByText("Create API tests")).not.toBeInTheDocument();

    expect(screen.queryByText("Deploy application")).not.toBeInTheDocument();
  });

  it("filters tasks by status", async () => {
    const user = userEvent.setup();

    renderTasks();

    await screen.findByText("Build landing page");

    const statusSelect = screen.getByDisplayValue("All Status");

    await user.selectOptions(statusSelect, "DONE");

    expect(screen.getByText("Deploy application")).toBeInTheDocument();

    expect(screen.queryByText("Build landing page")).not.toBeInTheDocument();

    expect(screen.queryByText("Create API tests")).not.toBeInTheDocument();
  });

  it("filters tasks by priority", async () => {
    const user = userEvent.setup();

    renderTasks();

    await screen.findByText("Build landing page");

    const prioritySelect = screen.getByDisplayValue("All Priority");

    await user.selectOptions(prioritySelect, "HIGH");

    expect(screen.getByText("Build landing page")).toBeInTheDocument();

    expect(screen.queryByText("Create API tests")).not.toBeInTheDocument();

    expect(screen.queryByText("Deploy application")).not.toBeInTheDocument();
  });

  it("opens the create task modal", async () => {
    const user = userEvent.setup();

    renderTasks();

    await screen.findByDisplayValue("Project Alpha");

    await user.click(
      screen.getByRole("button", {
        name: /new task/i,
      }),
    );

    expect(
      screen.getByRole("heading", {
        name: /add something worth shipping/i,
      }),
    ).toBeInTheDocument();

    expect(
      screen.getByPlaceholderText("e.g. Design authentication flow"),
    ).toBeInTheDocument();

    expect(
      screen.getByPlaceholderText("What needs to be done?"),
    ).toBeInTheDocument();
  });

  it("does not enable create button when title is invalid", async () => {
    const user = userEvent.setup();

    renderTasks();

    await screen.findByDisplayValue("Project Alpha");

    await user.click(
      screen.getByRole("button", {
        name: /new task/i,
      }),
    );

    const createButton = screen.getByRole("button", {
      name: /^create task$/i,
    });

    expect(createButton).toBeDisabled();
  });

  it("creates a task", async () => {
    const user = userEvent.setup();

    mockApi.mockImplementation(
      async (endpoint: string, options?: RequestInit) => {
        if (endpoint === "/projects") {
          return {
            success: true,
            message: "Projects retrieved successfully",
            data: projects,
          };
        }

        if (
          endpoint === "/projects/project-1/tasks" &&
          (!options?.method || options.method === "GET")
        ) {
          return {
            success: true,
            message: "Tasks retrieved successfully",
            data: tasks,
          };
        }

        if (
          endpoint === "/projects/project-1/tasks" &&
          options?.method === "POST"
        ) {
          return {
            success: true,
            message: "Task created successfully",
            data: {
              ...tasks[0],
              _id: "task-new",
              title: "New test task",
              description: "New description",
              priority: "MEDIUM",
              status: "TODO",
            },
          };
        }

        return {
          success: true,
          message: "Success",
          data: tasks[0],
        };
      },
    );

    renderTasks();

    await screen.findByDisplayValue("Project Alpha");

    await user.click(
      screen.getByRole("button", {
        name: /new task/i,
      }),
    );

    await user.type(
      screen.getByPlaceholderText("e.g. Design authentication flow"),
      "New test task",
    );

    await user.type(
      screen.getByPlaceholderText("What needs to be done?"),
      "New description",
    );

    const createButton = screen.getByRole("button", {
      name: /^create task$/i,
    });

    await waitFor(() => {
      expect(createButton).toBeEnabled();
    });

    await user.click(createButton);

    await waitFor(() => {
      expect(mockApi).toHaveBeenCalledWith(
        "/projects/project-1/tasks",
        expect.objectContaining({
          method: "POST",
          token: "test-token",
          body: expect.stringContaining('"title":"New test task"'),
        }),
      );
    });

    expect(
      screen.queryByRole("heading", {
        name: /add something worth shipping/i,
      }),
    ).not.toBeInTheDocument();
  });

  it("updates task status", async () => {
    const user = userEvent.setup();

    mockApi.mockImplementation(
      async (endpoint: string, options?: RequestInit) => {
        if (endpoint === "/projects") {
          return {
            success: true,
            message: "Projects retrieved successfully",
            data: projects,
          };
        }

        if (
          endpoint === "/projects/project-1/tasks" &&
          (!options?.method || options.method === "GET")
        ) {
          return {
            success: true,
            message: "Tasks retrieved successfully",
            data: tasks,
          };
        }

        if (
          endpoint === "/projects/project-1/tasks/task-1" &&
          options?.method === "PATCH"
        ) {
          return {
            success: true,
            message: "Task updated successfully",
            data: {
              ...tasks[0],
              status: "IN_PROGRESS",
            },
          };
        }

        return {
          success: true,
          message: "Success",
          data: tasks[0],
        };
      },
    );

    renderTasks();

    await screen.findByText("Build landing page");

    const taskArticle = screen
      .getByText("Build landing page")
      .closest("article");

    expect(taskArticle).not.toBeNull();

    const startButton = within(taskArticle!).getByRole("button", {
      name: /start/i,
    });

    await user.click(startButton);

    await waitFor(() => {
      expect(mockApi).toHaveBeenCalledWith(
        "/projects/project-1/tasks/task-1",
        expect.objectContaining({
          method: "PATCH",
          token: "test-token",
          body: JSON.stringify({
            status: "IN_PROGRESS",
          }),
        }),
      );
    });
  });

  it("deletes a task", async () => {
    const user = userEvent.setup();

    mockApi.mockImplementation(
      async (endpoint: string, options?: RequestInit) => {
        if (endpoint === "/projects") {
          return {
            success: true,
            message: "Projects retrieved successfully",
            data: projects,
          };
        }

        if (
          endpoint === "/projects/project-1/tasks" &&
          (!options?.method || options.method === "GET")
        ) {
          return {
            success: true,
            message: "Tasks retrieved successfully",
            data: tasks,
          };
        }

        if (
          endpoint === "/projects/project-1/tasks/task-1" &&
          options?.method === "DELETE"
        ) {
          return {
            success: true,
            message: "Task deleted successfully",
            data: null,
          };
        }

        return {
          success: true,
          message: "Success",
          data: tasks[0],
        };
      },
    );

    renderTasks();

    await screen.findByText("Build landing page");

    const taskArticle = screen
      .getByText("Build landing page")
      .closest("article");

    expect(taskArticle).not.toBeNull();

    const deleteButton = taskArticle!.querySelector(
      'button[class*="text-red-300"]',
    );

    expect(deleteButton).not.toBeNull();

    await user.click(deleteButton!);

    await waitFor(() => {
      expect(mockApi).toHaveBeenCalledWith(
        "/projects/project-1/tasks/task-1",
        expect.objectContaining({
          method: "DELETE",
          token: "test-token",
        }),
      );
    });
  });

  it("switches projects and loads tasks for the selected project", async () => {
    const user = userEvent.setup();

    renderTasks();

    await screen.findByDisplayValue("Project Alpha");

    const projectSelect = screen.getByDisplayValue("Project Alpha");

    await user.selectOptions(projectSelect, "project-2");

    await waitFor(() => {
      expect(mockApi).toHaveBeenCalledWith(
        "/projects/project-2/tasks",
        expect.objectContaining({
          method: "GET",
          token: "test-token",
        }),
      );
    });

    expect(screen.getByText("No tasks found")).toBeInTheDocument();
  });

  it("shows no tasks state", async () => {
    mockApi.mockImplementation(async (endpoint: string) => {
      if (endpoint === "/projects") {
        return {
          success: true,
          message: "Projects retrieved successfully",
          data: projects,
        };
      }

      if (endpoint === "/projects/project-1/tasks") {
        return {
          success: true,
          message: "Tasks retrieved successfully",
          data: [],
        };
      }

      return {
        success: true,
        message: "Success",
        data: [],
      };
    });

    renderTasks();

    await waitFor(() => {
      expect(screen.getByText("No tasks found")).toBeInTheDocument();
    });
  });

  it("shows no projects state", async () => {
    mockApi.mockImplementation(async (endpoint: string) => {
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

    renderTasks();

    await waitFor(() => {
      expect(screen.getByText("No projects available")).toBeInTheDocument();
    });
  });

  it("closes create task modal", async () => {
    const user = userEvent.setup();

    renderTasks();

    await screen.findByDisplayValue("Project Alpha");

    await user.click(
      screen.getByRole("button", {
        name: /new task/i,
      }),
    );

    expect(
      screen.getByRole("heading", {
        name: /add something worth shipping/i,
      }),
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole("button", {
        name: /^cancel$/i,
      }),
    );

    await waitFor(() => {
      expect(
        screen.queryByRole("heading", {
          name: /add something worth shipping/i,
        }),
      ).not.toBeInTheDocument();
    });
  });

  it("opens the task details modal when a task card is clicked", async () => {
    const user = userEvent.setup();

    renderTasks();

    await screen.findByText("Build landing page");

    await user.click(
      screen.getByRole("button", {
        name: "Open details for Build landing page",
      }),
    );

    expect(screen.getByText("TASK DETAILS")).toBeInTheDocument();

    expect(screen.getByDisplayValue("Build landing page")).toBeInTheDocument();

    expect(
      screen.getByDisplayValue("Create the main landing page"),
    ).toBeInTheDocument();

    expect(
      screen.getByRole("button", { name: /save changes/i }),
    ).toBeInTheDocument();

    expect(
      screen.getByRole("button", { name: /delete task/i }),
    ).toBeInTheDocument();
  });

  it("closes the task details modal", async () => {
    const user = userEvent.setup();

    renderTasks();

    await screen.findByText("Build landing page");

    await user.click(
      screen.getByRole("button", {
        name: "Open details for Build landing page",
      }),
    );

    expect(screen.getByText("TASK DETAILS")).toBeInTheDocument();

    const modalCloseButton = screen
      .getByText("Full task overview.")
      .closest("div")?.parentElement?.querySelector("button");

    expect(modalCloseButton).not.toBeNull();

    await user.click(modalCloseButton as HTMLButtonElement);

    await waitFor(() => {
      expect(screen.queryByText("TASK DETAILS")).not.toBeInTheDocument();
    });
  });

  it("opens the task details modal from the pencil button", async () => {
    const user = userEvent.setup();

    renderTasks();

    await screen.findByText("Create API tests");

    const pencilButtons = screen.getAllByTitle("View & edit details");

    expect(pencilButtons.length).toBeGreaterThan(0);

    await user.click(pencilButtons[1]);

    expect(screen.getByText("TASK DETAILS")).toBeInTheDocument();

    expect(screen.getByDisplayValue("Create API tests")).toBeInTheDocument();
  });
});
