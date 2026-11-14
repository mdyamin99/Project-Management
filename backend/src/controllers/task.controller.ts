import { Request, Response } from "express";
import {
  createTask as createTaskService,
  getTasksByProject,
  getTaskById,
  updateTask as updateTaskService,
  deleteTask as deleteTaskService,
} from "../services/task.service.js";
import {
  createTaskSchema,
  updateTaskSchema,
  taskFilterSchema,
} from "../schemas/task.schema.js";
import { AppError } from "../utils/app-error.js";

type ProjectParams = {
  projectId: string;
};

type TaskParams = {
  projectId: string;
  taskId: string;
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

export const createTask = async (
  req: Request<ProjectParams>,
  res: Response,
) => {
  const userId = getAuthenticatedUserId(req);
  const validatedData = createTaskSchema.parse(req.body);

  const task = await createTaskService(
    req.params.projectId,
    userId,
    validatedData,
  );

  return res.status(201).json({
    success: true,
    message: "Task created successfully",
    data: task,
  });
};

export const getProjectTasks = async (
  req: Request<ProjectParams>,
  res: Response,
) => {
  const userId = getAuthenticatedUserId(req);

  const filters = taskFilterSchema.parse(req.query);

  const tasks = await getTasksByProject(req.params.projectId, userId, filters);

  return res.status(200).json({
    success: true,
    message: "Tasks retrieved successfully",
    data: tasks,
  });
};

export const getTask = async (req: Request<TaskParams>, res: Response) => {
  const userId = getAuthenticatedUserId(req);

  const task = await getTaskById(
    req.params.projectId,
    req.params.taskId,
    userId,
  );

  return res.status(200).json({
    success: true,
    message: "Task retrieved successfully",
    data: task,
  });
};

export const updateTask = async (req: Request<TaskParams>, res: Response) => {
  const userId = getAuthenticatedUserId(req);
  const validatedData = updateTaskSchema.parse(req.body);

  const task = await updateTaskService(
    req.params.projectId,
    req.params.taskId,
    userId,
    validatedData,
  );

  return res.status(200).json({
    success: true,
    message: "Task updated successfully",
    data: task,
  });
};

export const deleteTask = async (req: Request<TaskParams>, res: Response) => {
  const userId = getAuthenticatedUserId(req);

  const result = await deleteTaskService(
    req.params.projectId,
    req.params.taskId,
    userId,
  );

  return res.status(200).json({
    success: true,
    message: "Task deleted successfully",
    data: result,
  });
};
