import {
  createProject as createProjectRepo,
  findProjectById,
  findProjectByIdWithMembers,
  findProjectsByUser,
  updateProject as updateProjectRepo,
  deleteProject as deleteProjectRepo,
  addProjectMember,
  removeProjectMember,
} from "../repositories/project.repository.js";

import {
  findUserById,
  findUserByEmail,
} from "../repositories/user.repository.js";

import type {
  CreateProjectInput,
  UpdateProjectInput,
} from "../schemas/project.schema.js";

import { AppError } from "../utils/app-error.js";
import { Types } from "mongoose";
import type { IProject } from "../models/project.model.js";

const validateObjectId = (id: string, fieldName: string) => {
  if (!Types.ObjectId.isValid(id)) {
    throw new AppError(`Invalid ${fieldName}`, 400, "INVALID_ID");
  }
};

const assertOwner = (project: IProject, userId: string) => {
  if (project.owner.toString() !== userId) {
    throw new AppError(
      "Only the project owner can perform this action",
      403,
      "FORBIDDEN",
    );
  }
};

const assertOwnerOrMember = (project: IProject, userId: string) => {
  const isOwner = project.owner.toString() === userId;

  const isMember = project.members.some(
    (member: Types.ObjectId) => member.toString() === userId,
  );

  if (!isOwner && !isMember) {
    throw new AppError(
      "You do not have access to this project",
      403,
      "FORBIDDEN",
    );
  }
};

export const createProject = async (
  data: CreateProjectInput,
  userId: string,
) => {
  return createProjectRepo({
    name: data.name,
    description: data.description,
    owner: userId,
  });
};

export const getProjects = async (userId: string) => {
  return findProjectsByUser(userId);
};

export const getProjectById = async (projectId: string, userId: string) => {
  validateObjectId(projectId, "project ID");

  const project = await findProjectById(projectId);

  if (!project) {
    throw new AppError("Project not found", 404, "PROJECT_NOT_FOUND");
  }

  assertOwnerOrMember(project, userId);

  return findProjectByIdWithMembers(projectId);
};

export const updateProject = async (
  projectId: string,
  userId: string,
  data: UpdateProjectInput,
) => {
  validateObjectId(projectId, "project ID");

  const project = await findProjectById(projectId);

  if (!project) {
    throw new AppError("Project not found", 404, "PROJECT_NOT_FOUND");
  }

  assertOwner(project, userId);

  const updatedProject = await updateProjectRepo(projectId, data);

  if (!updatedProject) {
    throw new AppError("Project not found", 404, "PROJECT_NOT_FOUND");
  }

  return findProjectByIdWithMembers(projectId);
};

export const deleteProject = async (projectId: string, userId: string) => {
  validateObjectId(projectId, "project ID");

  const project = await findProjectById(projectId);

  if (!project) {
    throw new AppError("Project not found", 404, "PROJECT_NOT_FOUND");
  }

  assertOwner(project, userId);

  await deleteProjectRepo(projectId);

  return {
    id: project._id,
  };
};

export const addMember = async (
  projectId: string,
  userId: string,
  targetUserId: string,
) => {
  validateObjectId(projectId, "project ID");

  const project = await findProjectById(projectId);

  if (!project) {
    throw new AppError("Project not found", 404, "PROJECT_NOT_FOUND");
  }

  assertOwner(project, userId);

  const identifier = targetUserId.trim();

  if (!identifier) {
    throw new AppError("User ID or email is required", 400, "INVALID_ID");
  }

  const byId = Types.ObjectId.isValid(identifier)
    ? await findUserById(identifier)
    : null;

  const targetUser = byId ?? (await findUserByEmail(identifier));

  if (!targetUser) {
    throw new AppError(
      "No user found with that ID or email",
      404,
      "USER_NOT_FOUND",
    );
  }

  const targetId = targetUser._id.toString();

  if (project.owner.toString() === targetId) {
    throw new AppError(
      "Project owner is already the owner",
      409,
      "USER_ALREADY_OWNER",
    );
  }

  const alreadyMember = project.members.some(
    (member: Types.ObjectId) => member.toString() === targetId,
  );

  if (alreadyMember) {
    throw new AppError(
      "User is already a project member",
      409,
      "USER_ALREADY_MEMBER",
    );
  }

  return addProjectMember(projectId, targetId);
};

export const removeMember = async (
  projectId: string,
  userId: string,
  targetUserId: string,
) => {
  validateObjectId(projectId, "project ID");
  validateObjectId(targetUserId, "user ID");

  const project = await findProjectById(projectId);

  if (!project) {
    throw new AppError("Project not found", 404, "PROJECT_NOT_FOUND");
  }

  assertOwner(project, userId);

  const isMember = project.members.some(
    (member: Types.ObjectId) => member.toString() === targetUserId,
  );

  if (!isMember) {
    throw new AppError("User is not a project member", 404, "MEMBER_NOT_FOUND");
  }

  return removeProjectMember(projectId, targetUserId);
};
