import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  mockCreateCommentRepo,
  mockFindCommentsByTask,
  mockFindCommentById,
  mockDeleteCommentRepo,
  mockFindProjectById,
  mockFindTaskById,
  mockNotifyProjectOwner,
} = vi.hoisted(() => ({
  mockCreateCommentRepo: vi.fn(),
  mockFindCommentsByTask: vi.fn(),
  mockFindCommentById: vi.fn(),
  mockDeleteCommentRepo: vi.fn(),
  mockFindProjectById: vi.fn(),
  mockFindTaskById: vi.fn(),
  mockNotifyProjectOwner: vi.fn(),
}));

vi.mock("../repositories/comment.repository.js", () => ({
  createComment: mockCreateCommentRepo,
  findCommentsByTask: mockFindCommentsByTask,
  findCommentById: mockFindCommentById,
  deleteComment: mockDeleteCommentRepo,
}));

vi.mock("../repositories/project.repository.js", () => ({
  findProjectById: mockFindProjectById,
}));

vi.mock("../repositories/task.repository.js", () => ({
  findTaskById: mockFindTaskById,
}));

vi.mock("./notification.service.js", () => ({
  notifyProjectOwner: mockNotifyProjectOwner,
}));

import {
  createComment,
  getTaskComments,
  deleteComment,
} from "./comment.service.js";

const OWNER_ID = "653a1f9c8b1c2d000000000a";
const MEMBER_ID = "653a1f9c8b1c2d000000000b";
const OUTSIDER_ID = "653a1f9c8b1c2d000000000c";

const PROJECT_ID = "653a1f9c8b1c2d0000000001";
const TASK_ID = "653a1f9c8b1c2d0000000002";
const COMMENT_ID = "653a1f9c8b1c2d0000000003";

const makeProject = () => ({
  _id: PROJECT_ID,
  name: "Test Project",
  owner: { toString: () => OWNER_ID },
  members: [{ toString: () => MEMBER_ID }],
});

const makeTask = () => ({
  _id: TASK_ID,
  title: "Commented task",
  project: { toString: () => PROJECT_ID },
});

describe("Comment Service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockNotifyProjectOwner.mockResolvedValue(undefined);
    mockFindProjectById.mockResolvedValue(makeProject());
    mockFindTaskById.mockResolvedValue(makeTask());
  });

  describe("createComment", () => {
    it("should create a comment and notify the owner", async () => {
      const comment = { _id: COMMENT_ID, content: "Nice work" };
      mockCreateCommentRepo.mockResolvedValue(comment);

      const result = await createComment(PROJECT_ID, TASK_ID, MEMBER_ID, {
        content: "Nice work",
      });

      expect(result).toBe(comment);

      expect(mockCreateCommentRepo).toHaveBeenCalledWith({
        content: "Nice work",
        task: TASK_ID,
        author: MEMBER_ID,
      });

      expect(mockNotifyProjectOwner).toHaveBeenCalledWith(
        expect.objectContaining({
          ownerUserId: OWNER_ID,
          actorId: MEMBER_ID,
          type: "COMMENT_CREATED",
        }),
      );
    });

    it("should reject a user without project access", async () => {
      await expect(
        createComment(PROJECT_ID, TASK_ID, OUTSIDER_ID, {
          content: "Let me in",
        }),
      ).rejects.toMatchObject({
        statusCode: 403,
        code: "FORBIDDEN",
      });

      expect(mockCreateCommentRepo).not.toHaveBeenCalled();
    });

    it("should reject when the task belongs to another project", async () => {
      mockFindTaskById.mockResolvedValue({
        _id: TASK_ID,
        project: { toString: () => "653a1f9c8b1c2d0000000099" },
      });

      await expect(
        createComment(PROJECT_ID, TASK_ID, MEMBER_ID, { content: "Hi" }),
      ).rejects.toMatchObject({
        statusCode: 404,
        code: "TASK_NOT_FOUND",
      });
    });

    it("should reject an invalid task id", async () => {
      await expect(
        createComment(PROJECT_ID, "bad-id", MEMBER_ID, { content: "Hi" }),
      ).rejects.toMatchObject({
        statusCode: 400,
        code: "INVALID_ID",
      });
    });
  });

  describe("getTaskComments", () => {
    it("should return the comments of an accessible task", async () => {
      const comments = [{ _id: COMMENT_ID, content: "First" }];
      mockFindCommentsByTask.mockResolvedValue(comments);

      const result = await getTaskComments(PROJECT_ID, TASK_ID, MEMBER_ID);

      expect(result).toBe(comments);
      expect(mockFindCommentsByTask).toHaveBeenCalledWith(TASK_ID);
    });

    it("should reject a user without project access", async () => {
      await expect(
        getTaskComments(PROJECT_ID, TASK_ID, OUTSIDER_ID),
      ).rejects.toMatchObject({
        statusCode: 403,
        code: "FORBIDDEN",
      });
    });
  });

  describe("deleteComment", () => {
    it("should let the author delete their own comment", async () => {
      mockFindCommentById.mockResolvedValue({
        _id: COMMENT_ID,
        task: { toString: () => TASK_ID },
        author: { toString: () => MEMBER_ID },
      });

      mockDeleteCommentRepo.mockResolvedValue({ _id: COMMENT_ID });

      const result = await deleteComment(
        PROJECT_ID,
        TASK_ID,
        COMMENT_ID,
        MEMBER_ID,
      );

      expect(result).toEqual({ id: COMMENT_ID });
      expect(mockDeleteCommentRepo).toHaveBeenCalledWith(COMMENT_ID);
    });

    it("should reject deleting someone else's comment", async () => {
      mockFindCommentById.mockResolvedValue({
        _id: COMMENT_ID,
        task: { toString: () => TASK_ID },
        author: { toString: () => MEMBER_ID },
      });

      await expect(
        deleteComment(PROJECT_ID, TASK_ID, COMMENT_ID, OWNER_ID),
      ).rejects.toMatchObject({
        statusCode: 403,
        code: "FORBIDDEN",
      });

      expect(mockDeleteCommentRepo).not.toHaveBeenCalled();
    });

    it("should reject when the comment does not exist", async () => {
      mockFindCommentById.mockResolvedValue(null);

      await expect(
        deleteComment(PROJECT_ID, TASK_ID, COMMENT_ID, MEMBER_ID),
      ).rejects.toMatchObject({
        statusCode: 404,
        code: "COMMENT_NOT_FOUND",
      });
    });

    it("should reject a comment that belongs to another task", async () => {
      mockFindCommentById.mockResolvedValue({
        _id: COMMENT_ID,
        task: { toString: () => "653a1f9c8b1c2d0000000099" },
        author: { toString: () => MEMBER_ID },
      });

      await expect(
        deleteComment(PROJECT_ID, TASK_ID, COMMENT_ID, MEMBER_ID),
      ).rejects.toMatchObject({
        statusCode: 404,
        code: "COMMENT_NOT_FOUND",
      });
    });
  });
});
