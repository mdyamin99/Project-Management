import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  mockCreateTaskRepo,
  mockFindTaskById,
  mockFindTasksByProject,
  mockUpdateTaskRepo,
  mockDeleteTaskRepo,
  mockFindProjectById,
  mockFindUserById,
  mockFindUserByEmail,
  mockNotifyProjectOwner,
} = vi.hoisted(() => ({
  mockCreateTaskRepo: vi.fn(),
  mockFindTaskById: vi.fn(),
  mockFindTasksByProject: vi.fn(),
  mockUpdateTaskRepo: vi.fn(),
  mockDeleteTaskRepo: vi.fn(),
  mockFindProjectById: vi.fn(),
  mockFindUserById: vi.fn(),
  mockFindUserByEmail: vi.fn(),
  mockNotifyProjectOwner: vi.fn(),
}));

vi.mock("../repositories/task.repository.js", () => ({
  createTask: mockCreateTaskRepo,
  findTaskById: mockFindTaskById,
  findTasksByProject: mockFindTasksByProject,
  updateTask: mockUpdateTaskRepo,
  deleteTask: mockDeleteTaskRepo,
}));

vi.mock("../repositories/project.repository.js", () => ({
  findProjectById: mockFindProjectById,
}));

vi.mock("../repositories/user.repository.js", () => ({
  findUserById: mockFindUserById,
  findUserByEmail: mockFindUserByEmail,
}));

vi.mock("./notification.service.js", () => ({
  notifyProjectOwner: mockNotifyProjectOwner,
}));

import {
  createTask,
  getTasksByProject,
  getTaskById,
  updateTask,
  deleteTask,
} from "./task.service.js";

const OWNER_ID = "653a1f9c8b1c2d000000000a";
const MEMBER_ID = "653a1f9c8b1c2d000000000b";
const OUTSIDER_ID = "653a1f9c8b1c2d000000000c";

const PROJECT_ID = "653a1f9c8b1c2d0000000001";
const TASK_ID = "653a1f9c8b1c2d0000000002";

const makeProject = (ownerId = OWNER_ID, memberIds: string[] = [MEMBER_ID]) => ({
  _id: PROJECT_ID,
  name: "Test Project",
  owner: { toString: () => ownerId },
  members: memberIds.map((id) => ({ toString: () => id })),
});

describe("Task Service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockNotifyProjectOwner.mockResolvedValue(undefined);
  });

  describe("createTask", () => {
    it("should create a task and notify the project owner", async () => {
      mockFindProjectById.mockResolvedValue(makeProject());

      const createdTask = { _id: TASK_ID, title: "New task" };
      mockCreateTaskRepo.mockResolvedValue(createdTask);

      const result = await createTask(PROJECT_ID, OWNER_ID, {
        title: "New task",
      });

      expect(result).toBe(createdTask);

      expect(mockCreateTaskRepo).toHaveBeenCalledWith(
        expect.objectContaining({
          title: "New task",
          project: PROJECT_ID,
        }),
      );

      expect(mockNotifyProjectOwner).toHaveBeenCalledWith(
        expect.objectContaining({
          ownerUserId: OWNER_ID,
          actorId: OWNER_ID,
          projectId: PROJECT_ID,
          type: "TASK_CREATED",
        }),
      );
    });

    it("should reject an invalid project id", async () => {
      await expect(createTask("bad-id", OWNER_ID, { title: "Task" })).rejects.toMatchObject({
        statusCode: 400,
        code: "INVALID_ID",
      });
    });

    it("should reject when the project does not exist", async () => {
      mockFindProjectById.mockResolvedValue(null);

      await expect(
        createTask(PROJECT_ID, OWNER_ID, { title: "Task" }),
      ).rejects.toMatchObject({
        statusCode: 404,
        code: "PROJECT_NOT_FOUND",
      });
    });

    it("should reject a user without project access", async () => {
      mockFindProjectById.mockResolvedValue(makeProject());

      await expect(
        createTask(PROJECT_ID, OUTSIDER_ID, { title: "Task" }),
      ).rejects.toMatchObject({
        statusCode: 403,
        code: "FORBIDDEN",
      });

      expect(mockCreateTaskRepo).not.toHaveBeenCalled();
    });

    it("should resolve an assignee email to a user id", async () => {
      mockFindProjectById.mockResolvedValue(makeProject());

      mockFindUserByEmail.mockResolvedValue({
        _id: { toString: () => MEMBER_ID },
      });

      mockCreateTaskRepo.mockResolvedValue({ _id: TASK_ID });

      await createTask(PROJECT_ID, OWNER_ID, {
        title: "Assigned task",
        assignedUser: "member@example.com",
      });

      expect(mockFindUserByEmail).toHaveBeenCalledWith("member@example.com");

      expect(mockCreateTaskRepo).toHaveBeenCalledWith(
        expect.objectContaining({ assignedUser: MEMBER_ID }),
      );
    });

    it("should reject assigning a user who is not a member", async () => {
      mockFindProjectById.mockResolvedValue(makeProject());

      mockFindUserById.mockResolvedValue({
        _id: { toString: () => OUTSIDER_ID },
      });

      await expect(
        createTask(PROJECT_ID, OWNER_ID, {
          title: "Assigned task",
          assignedUser: OUTSIDER_ID,
        }),
      ).rejects.toMatchObject({
        statusCode: 400,
        code: "INVALID_ASSIGNEE",
      });
    });

    it("should reject assigning an unknown user", async () => {
      mockFindProjectById.mockResolvedValue(makeProject());

      mockFindUserById.mockResolvedValue(null);
      mockFindUserByEmail.mockResolvedValue(null);

      await expect(
        createTask(PROJECT_ID, OWNER_ID, {
          title: "Assigned task",
          assignedUser: "ghost@example.com",
        }),
      ).rejects.toMatchObject({
        statusCode: 404,
        code: "USER_NOT_FOUND",
      });
    });
  });

  describe("getTasksByProject", () => {
    it("should return tasks for a project member with filters", async () => {
      mockFindProjectById.mockResolvedValue(makeProject());

      const tasks = [{ _id: TASK_ID, title: "Task" }];
      mockFindTasksByProject.mockResolvedValue(tasks);

      const result = await getTasksByProject(PROJECT_ID, MEMBER_ID, {
        status: "TODO",
        priority: "HIGH",
      });

      expect(result).toBe(tasks);

      expect(mockFindTasksByProject).toHaveBeenCalledWith(PROJECT_ID, {
        status: "TODO",
        priority: "HIGH",
      });
    });

    it("should reject a user without project access", async () => {
      mockFindProjectById.mockResolvedValue(makeProject());

      await expect(
        getTasksByProject(PROJECT_ID, OUTSIDER_ID),
      ).rejects.toMatchObject({
        statusCode: 403,
        code: "FORBIDDEN",
      });
    });

    it("should reject an invalid assigned user filter", async () => {
      await expect(
        getTasksByProject(PROJECT_ID, OWNER_ID, { assignedUser: "bad-id" }),
      ).rejects.toMatchObject({
        statusCode: 400,
        code: "INVALID_ID",
      });
    });
  });

  describe("getTaskById", () => {
    it("should return the task when it belongs to the project", async () => {
      mockFindProjectById.mockResolvedValue(makeProject());

      const task = {
        _id: TASK_ID,
        title: "Task",
        project: { toString: () => PROJECT_ID },
      };

      mockFindTaskById.mockResolvedValue(task);

      const result = await getTaskById(PROJECT_ID, TASK_ID, OWNER_ID);

      expect(result).toBe(task);
    });

    it("should reject a task from another project", async () => {
      mockFindProjectById.mockResolvedValue(makeProject());

      mockFindTaskById.mockResolvedValue({
        _id: TASK_ID,
        project: { toString: () => "653a1f9c8b1c2d0000000099" },
      });

      await expect(
        getTaskById(PROJECT_ID, TASK_ID, OWNER_ID),
      ).rejects.toMatchObject({
        statusCode: 404,
        code: "TASK_NOT_FOUND",
      });
    });
  });

  describe("updateTask", () => {
    it("should update fields and notify on status change", async () => {
      mockFindProjectById.mockResolvedValue(makeProject());

      mockFindTaskById.mockResolvedValue({
        _id: TASK_ID,
        title: "Old title",
        status: "TODO",
        priority: "MEDIUM",
        project: { toString: () => PROJECT_ID },
      });

      mockUpdateTaskRepo.mockResolvedValue({
        _id: TASK_ID,
        title: "New title",
        status: "DONE",
      });

      const result = await updateTask(PROJECT_ID, TASK_ID, OWNER_ID, {
        title: "New title",
        status: "DONE",
      });

      expect(result.status).toBe("DONE");

      expect(mockUpdateTaskRepo).toHaveBeenCalledWith(TASK_ID, {
        title: "New title",
        status: "DONE",
        dueDate: undefined,
      });

      expect(mockNotifyProjectOwner).toHaveBeenCalledWith(
        expect.objectContaining({ type: "TASK_UPDATED" }),
      );
    });

    it("should clear the assignee and due date when null is sent", async () => {
      mockFindProjectById.mockResolvedValue(makeProject());

      mockFindTaskById.mockResolvedValue({
        _id: TASK_ID,
        status: "TODO",
        priority: "MEDIUM",
        project: { toString: () => PROJECT_ID },
      });

      mockUpdateTaskRepo.mockResolvedValue({ _id: TASK_ID });

      await updateTask(PROJECT_ID, TASK_ID, OWNER_ID, {
        assignedUser: null,
        dueDate: null,
      });

      expect(mockUpdateTaskRepo).toHaveBeenCalledWith(TASK_ID, {
        assignedUser: null,
        dueDate: null,
      });

      expect(mockFindUserByEmail).not.toHaveBeenCalled();
    });

    it("should resolve an assignee email on update", async () => {
      mockFindProjectById.mockResolvedValue(makeProject());

      mockFindTaskById.mockResolvedValue({
        _id: TASK_ID,
        status: "TODO",
        priority: "MEDIUM",
        project: { toString: () => PROJECT_ID },
      });

      mockFindUserByEmail.mockResolvedValue({
        _id: { toString: () => MEMBER_ID },
      });

      mockUpdateTaskRepo.mockResolvedValue({ _id: TASK_ID });

      await updateTask(PROJECT_ID, TASK_ID, OWNER_ID, {
        assignedUser: "member@example.com",
      });

      expect(mockUpdateTaskRepo).toHaveBeenCalledWith(
        TASK_ID,
        expect.objectContaining({ assignedUser: MEMBER_ID }),
      );
    });

    it("should not notify when nothing relevant changed", async () => {
      mockFindProjectById.mockResolvedValue(makeProject());

      mockFindTaskById.mockResolvedValue({
        _id: TASK_ID,
        status: "TODO",
        priority: "MEDIUM",
        project: { toString: () => PROJECT_ID },
      });

      mockUpdateTaskRepo.mockResolvedValue({ _id: TASK_ID });

      await updateTask(PROJECT_ID, TASK_ID, OWNER_ID, {
        description: "Only a description change",
      });

      expect(mockNotifyProjectOwner).not.toHaveBeenCalled();
    });
  });

  describe("deleteTask", () => {
    it("should delete a task the user can access", async () => {
      mockFindProjectById.mockResolvedValue(makeProject());

      mockFindTaskById.mockResolvedValue({
        _id: TASK_ID,
        project: { toString: () => PROJECT_ID },
      });

      mockDeleteTaskRepo.mockResolvedValue({ _id: TASK_ID });

      const result = await deleteTask(PROJECT_ID, TASK_ID, OWNER_ID);

      expect(result).toEqual({ id: TASK_ID });
      expect(mockDeleteTaskRepo).toHaveBeenCalledWith(TASK_ID);
    });

    it("should reject when the task is already gone", async () => {
      mockFindProjectById.mockResolvedValue(makeProject());

      mockFindTaskById.mockResolvedValue({
        _id: TASK_ID,
        project: { toString: () => PROJECT_ID },
      });

      mockDeleteTaskRepo.mockResolvedValue(null);

      await expect(
        deleteTask(PROJECT_ID, TASK_ID, OWNER_ID),
      ).rejects.toMatchObject({
        statusCode: 404,
        code: "TASK_NOT_FOUND",
      });
    });
  });
});
