import { Types } from "mongoose";
import {
  createTask as createTaskRepo,
  findTaskById,
  findTasksByProject,
  updateTask as updateTaskRepo,
  deleteTask as deleteTaskRepo,
} from "../repositories/task.repository.js";
import { findProjectById } from "../repositories/project.repository.js";
import {
  findUserById,
  findUserByEmail,
} from "../repositories/user.repository.js";
import { notifyProjectOwner } from "./notification.service.js";
import type {
  CreateTaskInput,
  UpdateTaskInput,
  TaskFilterInput,
} from "../schemas/task.schema.js";
import { AppError } from "../utils/app-error.js";
import type { IProject } from "../models/project.model.js";

const validateObjectId = (id: string, fieldName: string) => {
  if (!Types.ObjectId.isValid(id)) {
    throw new AppError(`Invalid ${fieldName}`, 400, "INVALID_ID");
  }
};

const assertProjectAccess = (project: IProject, userId: string) => {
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

const assertUserCanBeAssigned = (project: IProject, targetUserId: string) => {
  const isOwner = project.owner.toString() === targetUserId;

  const isMember = project.members.some(
    (member: Types.ObjectId) => member.toString() === targetUserId,
  );

  if (!isOwner && !isMember) {
    throw new AppError(
      "Assigned user must be a project member",
      400,
      "INVALID_ASSIGNEE",
    );
  }
};

const resolveUserId = async (identifier: string): Promise<string> => {
  const value = identifier.trim();

  const byId = Types.ObjectId.isValid(value) ? await findUserById(value) : null;

  const user = byId ?? (await findUserByEmail(value));

  if (!user) {
    throw new AppError(
      "No assigned user found with that ID or email",
      404,
      "USER_NOT_FOUND",
    );
  }

  return user._id.toString();
};

const validateAssignedUser = async (
  project: IProject,
  assignedIdentifier: string,
): Promise<string> => {
  const targetUserId = await resolveUserId(assignedIdentifier);

  assertUserCanBeAssigned(project, targetUserId);

  return targetUserId;
};

export const createTask = async (
  projectId: string,
  userId: string,
  data: CreateTaskInput,
) => {
  validateObjectId(projectId, "project ID");

  const project = await findProjectById(projectId);

  if (!project) {
    throw new AppError("Project not found", 404, "PROJECT_NOT_FOUND");
  }

  assertProjectAccess(project, userId);

  const assignedUserId = data.assignedUser
    ? await validateAssignedUser(project, data.assignedUser)
    : undefined;

  const createdTask = await createTaskRepo({
    title: data.title,
    description: data.description,
    project: projectId,
    assignedUser: assignedUserId,
    status: data.status,
    priority: data.priority,
    dueDate: data.dueDate ? new Date(data.dueDate) : undefined,
  });

  await notifyProjectOwner({
    ownerUserId: project.owner.toString(),
    actorId: userId,
    projectId,
    type: "TASK_CREATED",
    title: "New task created",
    message: (actorName) =>
      `${actorName} created the task "${createdTask.title}" in project "${project.name}".`,
  });

  return createdTask;
};

export const getTasksByProject = async (
  projectId: string,
  userId: string,
  filters?: TaskFilterInput,
) => {
  validateObjectId(projectId, "project ID");

  if (filters?.assignedUser) {
    validateObjectId(filters.assignedUser, "assigned user ID");
  }

  const project = await findProjectById(projectId);

  if (!project) {
    throw new AppError("Project not found", 404, "PROJECT_NOT_FOUND");
  }

  assertProjectAccess(project, userId);

  return findTasksByProject(projectId, filters);
};

export const getTaskById = async (
  projectId: string,
  taskId: string,
  userId: string,
) => {
  validateObjectId(projectId, "project ID");
  validateObjectId(taskId, "task ID");

  const project = await findProjectById(projectId);

  if (!project) {
    throw new AppError("Project not found", 404, "PROJECT_NOT_FOUND");
  }

  assertProjectAccess(project, userId);

  const task = await findTaskById(taskId);

  if (!task) {
    throw new AppError("Task not found", 404, "TASK_NOT_FOUND");
  }

  if (task.project.toString() !== projectId) {
    throw new AppError(
      "Task does not belong to this project",
      404,
      "TASK_NOT_FOUND",
    );
  }

  return task;
};

export const updateTask = async (
  projectId: string,
  taskId: string,
  userId: string,
  data: UpdateTaskInput,
) => {
  const task = await getTaskById(projectId, taskId, userId);

  const project = await findProjectById(projectId);

  if (!project) {
    throw new AppError("Project not found", 404, "PROJECT_NOT_FOUND");
  }

  let assignedUserId: string | null | undefined;

  if (data.assignedUser === null) {
    assignedUserId = null;
  } else if (data.assignedUser !== undefined) {
    assignedUserId = await validateAssignedUser(project, data.assignedUser);
  }

  const updateData = {
    ...data,
    dueDate:
      data.dueDate === undefined
        ? undefined
        : data.dueDate === null
          ? null
          : new Date(data.dueDate),
  };

  if (assignedUserId === undefined) {
    delete updateData.assignedUser;
  } else {
    updateData.assignedUser = assignedUserId;
  }

  const previousStatus = task.status;
  const previousPriority = task.priority;

  const updatedTask = await updateTaskRepo(task._id.toString(), updateData);

  if (!updatedTask) {
    throw new AppError("Task not found", 404, "TASK_NOT_FOUND");
  }

  const statusChanged =
    data.status !== undefined && data.status !== previousStatus;

  const priorityChanged =
    data.priority !== undefined && data.priority !== previousPriority;

  if (statusChanged || priorityChanged) {
    await notifyProjectOwner({
      ownerUserId: project.owner.toString(),
      actorId: userId,
      projectId,
      type: "TASK_UPDATED",
      title: "Task updated",
      message: (actorName) => {
        const changes: string[] = [];

        if (statusChanged) {
          changes.push(`status to ${data.status}`);
        }

        if (priorityChanged) {
          changes.push(`priority to ${data.priority}`);
        }

        return `${actorName} updated "${updatedTask.title}" — changed ${changes.join(" and ")}.`;
      },
    });
  }

  return updatedTask;
};

export const deleteTask = async (
  projectId: string,
  taskId: string,
  userId: string,
) => {
  await getTaskById(projectId, taskId, userId);

  const deletedTask = await deleteTaskRepo(taskId);

  if (!deletedTask) {
    throw new AppError("Task not found", 404, "TASK_NOT_FOUND");
  }

  return { id: deletedTask._id };
};
