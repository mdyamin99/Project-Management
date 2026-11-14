import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import ProjectDetails from "../ProjectDetails";

const { mockApi, mockNavigate } = vi.hoisted(() => ({
  mockApi: vi.fn(),
  mockNavigate: vi.fn(),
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

vi.mock("react-router-dom", async () => {
  const actual =
    await vi.importActual<typeof import("react-router-dom")>(
      "react-router-dom",
    );

  return {
    ...actual,
    useNavigate: () => mockNavigate,
    useParams: () => ({
      projectId: "project-1",
    }),
  };
});

const mockProject = {
  _id: "project-1",
  name: "Project Alpha",
  description: "Build an amazing product",
  owner: "user-1",
  members: [
    {
      _id: "user-1",
      name: "Test User",
      email: "test@example.com",
    },
    {
      _id: "user-2",
      name: "John Doe",
      email: "john@example.com",
    },
  ],
  createdAt: "2026-01-01T10:00:00.000Z",
  updatedAt: "2026-01-10T10:00:00.000Z",
};

const mockTasks = [
  {
    _id: "task-1",
    title: "Build Dashboard",
    description: "Create dashboard UI",
    project: "project-1",
    assignedUser: {
      _id: "user-2",
      name: "John Doe",
      email: "john@example.com",
    },
    status: "IN_PROGRESS",
    priority: "HIGH",
    dueDate: "2026-01-20T10:00:00.000Z",
    createdAt: "2026-01-01T10:00:00.000Z",
    updatedAt: "2026-01-10T10:00:00.000Z",
  },
  {
    _id: "task-2",
    title: "Write Tests",
    description: "Write frontend tests",
    project: "project-1",
    assignedUser: null,
    status: "TODO",
    priority: "MEDIUM",
    dueDate: null,
    createdAt: "2026-01-02T10:00:00.000Z",
    updatedAt: "2026-01-10T10:00:00.000Z",
  },
];

const mockComments = {
  "task-1": [
    {
      _id: "comment-1",
      content: "Dashboard looks good.",
      task: "task-1",
      author: {
        _id: "user-1",
        name: "Test User",
        email: "test@example.com",
      },
      createdAt: "2026-01-11T10:00:00.000Z",
      updatedAt: "2026-01-11T10:00:00.000Z",
    },
  ],
  "task-2": [],
};

const renderProjectDetails = () =>
  render(
    <MemoryRouter initialEntries={["/projects/project-1"]}>
      <ProjectDetails />
    </MemoryRouter>,
  );

function setupDefaultApi() {
  mockApi.mockImplementation((endpoint: string) => {
    if (endpoint === "/projects/project-1") {
      return Promise.resolve({
        success: true,
        message: "Project retrieved successfully",
        data: mockProject,
      });
    }

    if (endpoint === "/projects/project-1/tasks") {
      return Promise.resolve({
        success: true,
        message: "Tasks retrieved successfully",
        data: mockTasks,
      });
    }

    if (endpoint === "/projects/project-1/tasks/task-1/comments") {
      return Promise.resolve({
        success: true,
        message: "Comments retrieved successfully",
        data: mockComments["task-1"],
      });
    }

    if (endpoint === "/projects/project-1/tasks/task-2/comments") {
      return Promise.resolve({
        success: true,
        message: "Comments retrieved successfully",
        data: mockComments["task-2"],
      });
    }

    return Promise.reject(new Error(`Unhandled API endpoint: ${endpoint}`));
  });
}

describe("ProjectDetails page", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    setupDefaultApi();
  });

  it("renders loading state initially", () => {
    mockApi.mockImplementation(
      () =>
        new Promise(() => {
        }),
    );

    renderProjectDetails();

    expect(screen.getByText("Loading project...")).toBeInTheDocument();
  });

  it("loads project successfully", async () => {
    renderProjectDetails();

    expect(
      await screen.findByRole("heading", {
        name: "Project Alpha",
      }),
    ).toBeInTheDocument();

    expect(mockApi).toHaveBeenCalledWith("/projects/project-1", {
      method: "GET",
      token: "test-token",
    });
  });

  it("renders project information", async () => {
    renderProjectDetails();

    await screen.findByRole("heading", {
      name: "Project Alpha",
    });

    expect(screen.getByText("Build an amazing product")).toBeInTheDocument();

    expect(screen.getByText("Project Workspace")).toBeInTheDocument();

    expect(screen.getByText("Project")).toBeInTheDocument();

    expect(screen.getAllByText("Owner").length).toBeGreaterThan(0);
  });

  it("renders project statistics", async () => {
    renderProjectDetails();

    await screen.findByRole("heading", {
      name: "Project Alpha",
    });

    expect(screen.getByText("Team Members")).toBeInTheDocument();

    expect(screen.getByText("Created")).toBeInTheDocument();

    expect(screen.getByText("Last Updated")).toBeInTheDocument();

    expect(
      screen.getByText(new Date(mockProject.createdAt).toLocaleDateString()),
    ).toBeInTheDocument();

    expect(
      screen.getByText(new Date(mockProject.updatedAt).toLocaleDateString()),
    ).toBeInTheDocument();
  });

  it("renders project members", async () => {
    renderProjectDetails();

    await screen.findByRole("heading", {
      name: "Project Alpha",
    });

    expect(screen.getByText("Project Members")).toBeInTheDocument();

    expect(screen.getByText("2 members")).toBeInTheDocument();

    expect(screen.getAllByText("Test User").length).toBeGreaterThan(0);

    expect(screen.getByText("test@example.com")).toBeInTheDocument();

    expect(screen.getAllByText("John Doe").length).toBeGreaterThan(0);

    expect(screen.getByText("john@example.com")).toBeInTheDocument();
  });

  it("renders task list", async () => {
    renderProjectDetails();

    await screen.findByText("Build Dashboard");

    expect(screen.getByText("Task List")).toBeInTheDocument();

    expect(screen.getByText("Create dashboard UI")).toBeInTheDocument();

    expect(screen.getByText("Write Tests")).toBeInTheDocument();

    expect(screen.getByText("Write frontend tests")).toBeInTheDocument();

    expect(screen.getByText("IN PROGRESS")).toBeInTheDocument();

    expect(screen.getByText("TODO")).toBeInTheDocument();

    expect(screen.getByText("HIGH")).toBeInTheDocument();

    expect(screen.getByText("MEDIUM")).toBeInTheDocument();

    expect(screen.getByText("Unassigned")).toBeInTheDocument();
  });

  it("loads comments for tasks", async () => {
    renderProjectDetails();

    await screen.findByText("Build Dashboard");

    await waitFor(() => {
      expect(mockApi).toHaveBeenCalledWith(
        "/projects/project-1/tasks/task-1/comments",
        {
          method: "GET",
          token: "test-token",
        },
      );

      expect(mockApi).toHaveBeenCalledWith(
        "/projects/project-1/tasks/task-2/comments",
        {
          method: "GET",
          token: "test-token",
        },
      );
    });

    expect(
      await screen.findByText("Dashboard looks good."),
    ).toBeInTheDocument();
  });

  it("adds a new comment", async () => {
    mockApi.mockImplementation((endpoint: string, options?: RequestInit) => {
      if (endpoint === "/projects/project-1") {
        return Promise.resolve({
          success: true,
          message: "Project retrieved successfully",
          data: mockProject,
        });
      }

      if (endpoint === "/projects/project-1/tasks") {
        return Promise.resolve({
          success: true,
          message: "Tasks retrieved successfully",
          data: [mockTasks[0]],
        });
      }

      if (endpoint === "/projects/project-1/tasks/task-1/comments") {
        if (options?.method === "POST") {
          return Promise.resolve({
            success: true,
            message: "Comment added successfully",
            data: {
              _id: "comment-2",
              content: "New project comment",
              task: "task-1",
              author: {
                _id: "user-1",
                name: "Test User",
                email: "test@example.com",
              },
              createdAt: "2026-01-12T10:00:00.000Z",
              updatedAt: "2026-01-12T10:00:00.000Z",
            },
          });
        }

        return Promise.resolve({
          success: true,
          message: "Comments retrieved successfully",
          data: mockComments["task-1"],
        });
      }

      return Promise.resolve({
        success: true,
        message: "Success",
        data: [],
      });
    });

    renderProjectDetails();

    await screen.findByText("Build Dashboard");

    const input = screen.getByPlaceholderText("Write a comment...");

    fireEvent.change(input, {
      target: {
        value: "New project comment",
      },
    });

    const commentForm = input.parentElement;

    expect(commentForm).not.toBeNull();

    const sendButton = commentForm?.querySelector("button");

    expect(sendButton).not.toBeNull();

    fireEvent.click(sendButton as HTMLButtonElement);

    await waitFor(() => {
      expect(mockApi).toHaveBeenCalledWith(
        "/projects/project-1/tasks/task-1/comments",
        expect.objectContaining({
          method: "POST",
          token: "test-token",
          body: JSON.stringify({
            content: "New project comment",
          }),
        }),
      );
    });

    expect(await screen.findByText("New project comment")).toBeInTheDocument();
  });

  it("adds a project member", async () => {
    const updatedProject = {
      ...mockProject,
      members: [
        ...mockProject.members,
        {
          _id: "user-3",
          name: "Jane Doe",
          email: "jane@example.com",
        },
      ],
    };

    mockApi.mockImplementation((endpoint: string, options?: RequestInit) => {
      if (endpoint === "/projects/project-1") {
        return Promise.resolve({
          success: true,
          message: "Project retrieved successfully",
          data: mockProject,
        });
      }

      if (endpoint === "/projects/project-1/tasks") {
        return Promise.resolve({
          success: true,
          message: "Tasks retrieved successfully",
          data: [],
        });
      }

      if (
        endpoint === "/projects/project-1/members" &&
        options?.method === "POST"
      ) {
        return Promise.resolve({
          success: true,
          message: "Member added successfully",
          data: updatedProject,
        });
      }

      return Promise.resolve({
        success: true,
        message: "Success",
        data: [],
      });
    });

    renderProjectDetails();

    await screen.findByText("Project Members");

    const input = screen.getByPlaceholderText("Enter email or user ID");

    fireEvent.change(input, {
      target: {
        value: "user-3",
      },
    });

    const addMemberForm = input.parentElement;

    expect(addMemberForm).not.toBeNull();

    const addButton = addMemberForm?.querySelector("button");

    expect(addButton).not.toBeNull();

    fireEvent.click(addButton as HTMLButtonElement);

    await waitFor(() => {
      expect(mockApi).toHaveBeenCalledWith(
        "/projects/project-1/members",
        expect.objectContaining({
          method: "POST",
          token: "test-token",
          body: JSON.stringify({
            userId: "user-3",
          }),
        }),
      );
    });

    expect(await screen.findByText("Jane Doe")).toBeInTheDocument();
  });

  it("removes a project member", async () => {
    mockApi.mockImplementation((endpoint: string, options?: RequestInit) => {
      if (endpoint === "/projects/project-1") {
        return Promise.resolve({
          success: true,
          message: "Project retrieved successfully",
          data: mockProject,
        });
      }

      if (endpoint === "/projects/project-1/tasks") {
        return Promise.resolve({
          success: true,
          message: "Tasks retrieved successfully",
          data: [],
        });
      }

      if (
        endpoint === "/projects/project-1/members" &&
        options?.method === "DELETE"
      ) {
        return Promise.resolve({
          success: true,
          message: "Member removed successfully",
          data: {
            ...mockProject,
            members: [mockProject.members[0]],
          },
        });
      }

      return Promise.resolve({
        success: true,
        message: "Success",
        data: [],
      });
    });

    renderProjectDetails();

    await screen.findByText("John Doe");

    const originalConfirm = window.confirm;
    window.confirm = vi.fn(() => true);

    fireEvent.click(screen.getByTitle("Remove member"));

    await waitFor(() => {
      expect(mockApi).toHaveBeenCalledWith(
        "/projects/project-1/members",
        expect.objectContaining({
          method: "DELETE",
          token: "test-token",
          body: JSON.stringify({
            userId: "user-2",
          }),
        }),
      );
    });

    window.confirm = originalConfirm;
  });

  it("deletes project when owner confirms", async () => {
    mockApi.mockImplementation((endpoint: string, options?: RequestInit) => {
      if (endpoint === "/projects/project-1" && options?.method === "DELETE") {
        return Promise.resolve({
          success: true,
          message: "Project deleted successfully",
          data: mockProject,
        });
      }

      if (endpoint === "/projects/project-1") {
        return Promise.resolve({
          success: true,
          message: "Project retrieved successfully",
          data: mockProject,
        });
      }

      if (endpoint === "/projects/project-1/tasks") {
        return Promise.resolve({
          success: true,
          message: "Tasks retrieved successfully",
          data: [],
        });
      }

      return Promise.resolve({
        success: true,
        message: "Success",
        data: [],
      });
    });

    renderProjectDetails();

    await screen.findByRole("heading", {
      name: "Project Alpha",
    });

    const originalConfirm = window.confirm;
    window.confirm = vi.fn(() => true);

    fireEvent.click(
      screen.getByRole("button", {
        name: /delete project/i,
      }),
    );

    await waitFor(() => {
      expect(mockApi).toHaveBeenCalledWith("/projects/project-1", {
        method: "DELETE",
        token: "test-token",
      });
    });

    expect(mockNavigate).toHaveBeenCalledWith("/projects");

    window.confirm = originalConfirm;
  });

  it("shows empty states", async () => {
    mockApi.mockImplementation((endpoint: string) => {
      if (endpoint === "/projects/project-1") {
        return Promise.resolve({
          success: true,
          message: "Project retrieved successfully",
          data: {
            ...mockProject,
            members: [],
          },
        });
      }

      if (endpoint === "/projects/project-1/tasks") {
        return Promise.resolve({
          success: true,
          message: "Tasks retrieved successfully",
          data: [],
        });
      }

      return Promise.resolve({
        success: true,
        message: "Success",
        data: [],
      });
    });

    renderProjectDetails();

    expect(await screen.findByText("No members found.")).toBeInTheDocument();

    expect(screen.getByText("No tasks found.")).toBeInTheDocument();
  });

  it("shows description fallback", async () => {
    mockApi.mockImplementation((endpoint: string) => {
      if (endpoint === "/projects/project-1") {
        return Promise.resolve({
          success: true,
          message: "Project retrieved successfully",
          data: {
            ...mockProject,
            description: "",
          },
        });
      }

      if (endpoint === "/projects/project-1/tasks") {
        return Promise.resolve({
          success: true,
          message: "Tasks retrieved successfully",
          data: [],
        });
      }

      return Promise.resolve({
        success: true,
        message: "Success",
        data: [],
      });
    });

    renderProjectDetails();

    expect(
      await screen.findByText("No project description provided."),
    ).toBeInTheDocument();
  });

  it("redirects when project loading fails", async () => {
    mockApi.mockRejectedValue(new Error("Failed to load project"));

    renderProjectDetails();

    await waitFor(() => {
      expect(mockNavigate).toHaveBeenCalledWith("/projects");
    });
  });
});
