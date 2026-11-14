import { Request, Response } from "express";

import {
  createProject as createProjectService,
  getProjects,
  getProjectById,
  updateProject as updateProjectService,
  deleteProject as deleteProjectService,
  addMember,
  removeMember,
} from "../services/project.service.js";

import {
  createProjectSchema,
  updateProjectSchema,
  addProjectMemberSchema,
} from "../schemas/project.schema.js";

import { AppError } from "../utils/app-error.js";

type ProjectParams = {
  projectId: string;
};

const getAuthenticatedUserId = (req: Request): string => {
  if (!req.user) {
    throw new AppError(
      "Authentication required",
      401,
      "AUTHENTICATION_REQUIRED",
    );
  }

  return req.user.id;
};

export const createProject = async (req: Request, res: Response) => {
  const userId = getAuthenticatedUserId(req);

  const validatedData = createProjectSchema.parse(req.body);

  const project = await createProjectService(validatedData, userId);

  return res.status(201).json({
    success: true,
    message: "Project created successfully",
    data: project,
  });
};

export const getAllProjects = async (req: Request, res: Response) => {
  const userId = getAuthenticatedUserId(req);

  const projects = await getProjects(userId);

  return res.status(200).json({
    success: true,
    message: "Projects retrieved successfully",
    data: projects,
  });
};

export const getProject = async (
  req: Request<ProjectParams>,
  res: Response,
) => {
  const userId = getAuthenticatedUserId(req);

  const project = await getProjectById(req.params.projectId, userId);

  return res.status(200).json({
    success: true,
    message: "Project retrieved successfully",
    data: project,
  });
};

export const updateProject = async (
  req: Request<ProjectParams>,
  res: Response,
) => {
  const userId = getAuthenticatedUserId(req);

  const validatedData = updateProjectSchema.parse(req.body);

  const project = await updateProjectService(
    req.params.projectId,
    userId,
    validatedData,
  );

  return res.status(200).json({
    success: true,
    message: "Project updated successfully",
    data: project,
  });
};

export const deleteProject = async (
  req: Request<ProjectParams>,
  res: Response,
) => {
  const userId = getAuthenticatedUserId(req);

  const result = await deleteProjectService(req.params.projectId, userId);

  return res.status(200).json({
    success: true,
    message: "Project deleted successfully",
    data: result,
  });
};

export const addProjectMember = async (
  req: Request<ProjectParams>,
  res: Response,
) => {
  const userId = getAuthenticatedUserId(req);

  const validatedData = addProjectMemberSchema.parse(req.body);

  const project = await addMember(
    req.params.projectId,
    userId,
    validatedData.userId,
  );

  return res.status(200).json({
    success: true,
    message: "Project member added successfully",
    data: project,
  });
};

export const removeProjectMember = async (
  req: Request<ProjectParams>,
  res: Response,
) => {
  const userId = getAuthenticatedUserId(req);

  const validatedData = addProjectMemberSchema.parse(req.body);

  const project = await removeMember(
    req.params.projectId,
    userId,
    validatedData.userId,
  );

  return res.status(200).json({
    success: true,
    message: "Project member removed successfully",
    data: project,
  });
};
