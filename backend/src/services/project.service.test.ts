import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  mockCreateProjectRepo,
  mockFindProjectById,
  mockFindProjectByIdWithMembers,
  mockFindProjectsByUser,
  mockUpdateProjectRepo,
  mockDeleteProjectRepo,
  mockAddProjectMember,
  mockRemoveProjectMember,
  mockFindUserById,
  mockFindUserByEmail,
} = vi.hoisted(() => ({
  mockCreateProjectRepo: vi.fn(),
  mockFindProjectById: vi.fn(),
  mockFindProjectByIdWithMembers: vi.fn(),
  mockFindProjectsByUser: vi.fn(),
  mockUpdateProjectRepo: vi.fn(),
  mockDeleteProjectRepo: vi.fn(),
  mockAddProjectMember: vi.fn(),
  mockRemoveProjectMember: vi.fn(),
  mockFindUserById: vi.fn(),
  mockFindUserByEmail: vi.fn(),
}));

vi.mock("../repositories/project.repository.js", () => ({
  createProject: mockCreateProjectRepo,
  findProjectById: mockFindProjectById,
  findProjectByIdWithMembers: mockFindProjectByIdWithMembers,
  findProjectsByUser: mockFindProjectsByUser,
  updateProject: mockUpdateProjectRepo,
  deleteProject: mockDeleteProjectRepo,
  addProjectMember: mockAddProjectMember,
  removeProjectMember: mockRemoveProjectMember,
}));

vi.mock("../repositories/user.repository.js", () => ({
  findUserById: mockFindUserById,
  findUserByEmail: mockFindUserByEmail,
}));

import {
  createProject,
  getProjects,
  getProjectById,
  updateProject,
  deleteProject,
  addMember,
  removeMember,
} from "./project.service.js";

const OWNER_ID = "653a1f9c8b1c2d000000000a";
const MEMBER_ID = "653a1f9c8b1c2d000000000b";
const OUTSIDER_ID = "653a1f9c8b1c2d000000000c";
const PROJECT_ID = "653a1f9c8b1c2d0000000001";

const makeProject = (memberIds: string[] = [MEMBER_ID]) => ({
  _id: PROJECT_ID,
  name: "Test Project",
  owner: { toString: () => OWNER_ID },
  members: memberIds.map((id) => ({ toString: () => id })),
});

describe("Project Service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("createProject / getProjects", () => {
    it("should create a project owned by the user", async () => {
      const project = { _id: PROJECT_ID, name: "New Project" };
      mockCreateProjectRepo.mockResolvedValue(project);

      const result = await createProject({ name: "New Project" }, OWNER_ID);

      expect(result).toBe(project);

      expect(mockCreateProjectRepo).toHaveBeenCalledWith({
        name: "New Project",
        description: undefined,
        owner: OWNER_ID,
      });
    });

    it("should list the projects of a user", async () => {
      const projects = [{ _id: PROJECT_ID }];
      mockFindProjectsByUser.mockResolvedValue(projects);

      const result = await getProjects(OWNER_ID);

      expect(result).toBe(projects);
      expect(mockFindProjectsByUser).toHaveBeenCalledWith(OWNER_ID);
    });
  });

  describe("getProjectById", () => {
    it("should return the populated project for the owner", async () => {
      mockFindProjectById.mockResolvedValue(makeProject());
      mockFindProjectByIdWithMembers.mockResolvedValue(makeProject());

      const result = await getProjectById(PROJECT_ID, OWNER_ID);

      expect(result).toBeDefined();
      expect(mockFindProjectByIdWithMembers).toHaveBeenCalledWith(PROJECT_ID);
    });

    it("should allow a member to view the project", async () => {
      mockFindProjectById.mockResolvedValue(makeProject());
      mockFindProjectByIdWithMembers.mockResolvedValue(makeProject());

      await expect(
        getProjectById(PROJECT_ID, MEMBER_ID),
      ).resolves.toBeDefined();
    });

    it("should reject a user without access", async () => {
      mockFindProjectById.mockResolvedValue(makeProject());

      await expect(
        getProjectById(PROJECT_ID, OUTSIDER_ID),
      ).rejects.toMatchObject({
        statusCode: 403,
        code: "FORBIDDEN",
      });
    });

    it("should reject a missing project", async () => {
      mockFindProjectById.mockResolvedValue(null);

      await expect(
        getProjectById(PROJECT_ID, OWNER_ID),
      ).rejects.toMatchObject({
        statusCode: 404,
        code: "PROJECT_NOT_FOUND",
      });
    });
  });

  describe("updateProject", () => {
    it("should let the owner update and return the populated project", async () => {
      mockFindProjectById.mockResolvedValue(makeProject());
      mockUpdateProjectRepo.mockResolvedValue(makeProject());
      mockFindProjectByIdWithMembers.mockResolvedValue(makeProject());

      await updateProject(PROJECT_ID, OWNER_ID, { name: "Renamed" });

      expect(mockUpdateProjectRepo).toHaveBeenCalledWith(PROJECT_ID, {
        name: "Renamed",
      });
    });

    it("should reject a non-owner", async () => {
      mockFindProjectById.mockResolvedValue(makeProject());

      await expect(
        updateProject(PROJECT_ID, MEMBER_ID, { name: "Renamed" }),
      ).rejects.toMatchObject({
        statusCode: 403,
        code: "FORBIDDEN",
      });

      expect(mockUpdateProjectRepo).not.toHaveBeenCalled();
    });
  });

  describe("deleteProject", () => {
    it("should let the owner delete the project", async () => {
      mockFindProjectById.mockResolvedValue(makeProject());
      mockDeleteProjectRepo.mockResolvedValue({});

      const result = await deleteProject(PROJECT_ID, OWNER_ID);

      expect(result).toEqual({ id: PROJECT_ID });
      expect(mockDeleteProjectRepo).toHaveBeenCalledWith(PROJECT_ID);
    });

    it("should reject a non-owner", async () => {
      mockFindProjectById.mockResolvedValue(makeProject());

      await expect(
        deleteProject(PROJECT_ID, MEMBER_ID),
      ).rejects.toMatchObject({
        statusCode: 403,
        code: "FORBIDDEN",
      });
    });
  });

  describe("addMember", () => {
    it("should add a member by email", async () => {
      mockFindProjectById.mockResolvedValue(makeProject([]));

      mockFindUserByEmail.mockResolvedValue({
        _id: { toString: () => MEMBER_ID },
      });

      mockAddProjectMember.mockResolvedValue({});

      await addMember(PROJECT_ID, OWNER_ID, "member@example.com");

      expect(mockAddProjectMember).toHaveBeenCalledWith(PROJECT_ID, MEMBER_ID);
    });

    it("should reject adding the owner as a member", async () => {
      mockFindProjectById.mockResolvedValue(makeProject());

      mockFindUserById.mockResolvedValue({
        _id: { toString: () => OWNER_ID },
      });

      await expect(
        addMember(PROJECT_ID, OWNER_ID, OWNER_ID),
      ).rejects.toMatchObject({
        statusCode: 409,
        code: "USER_ALREADY_OWNER",
      });
    });

    it("should reject adding the same member twice", async () => {
      mockFindProjectById.mockResolvedValue(makeProject());

      mockFindUserById.mockResolvedValue({
        _id: { toString: () => MEMBER_ID },
      });

      await expect(
        addMember(PROJECT_ID, OWNER_ID, MEMBER_ID),
      ).rejects.toMatchObject({
        statusCode: 409,
        code: "USER_ALREADY_MEMBER",
      });

      expect(mockAddProjectMember).not.toHaveBeenCalled();
    });

    it("should reject a non-owner caller", async () => {
      mockFindProjectById.mockResolvedValue(makeProject());

      await expect(
        addMember(PROJECT_ID, MEMBER_ID, OUTSIDER_ID),
      ).rejects.toMatchObject({
        statusCode: 403,
        code: "FORBIDDEN",
      });
    });

    it("should reject an unknown user", async () => {
      mockFindProjectById.mockResolvedValue(makeProject());

      mockFindUserById.mockResolvedValue(null);
      mockFindUserByEmail.mockResolvedValue(null);

      await expect(
        addMember(PROJECT_ID, OWNER_ID, "ghost@example.com"),
      ).rejects.toMatchObject({
        statusCode: 404,
        code: "USER_NOT_FOUND",
      });
    });
  });

  describe("removeMember", () => {
    it("should remove an existing member", async () => {
      mockFindProjectById.mockResolvedValue(makeProject());
      mockRemoveProjectMember.mockResolvedValue({});

      await removeMember(PROJECT_ID, OWNER_ID, MEMBER_ID);

      expect(mockRemoveProjectMember).toHaveBeenCalledWith(
        PROJECT_ID,
        MEMBER_ID,
      );
    });

    it("should reject removing a user who is not a member", async () => {
      mockFindProjectById.mockResolvedValue(makeProject());

      await expect(
        removeMember(PROJECT_ID, OWNER_ID, OUTSIDER_ID),
      ).rejects.toMatchObject({
        statusCode: 404,
        code: "MEMBER_NOT_FOUND",
      });
    });

    it("should reject a non-owner caller", async () => {
      mockFindProjectById.mockResolvedValue(makeProject());

      await expect(
        removeMember(PROJECT_ID, MEMBER_ID, MEMBER_ID),
      ).rejects.toMatchObject({
        statusCode: 403,
        code: "FORBIDDEN",
      });
    });
  });
});
