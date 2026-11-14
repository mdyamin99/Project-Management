import { Types } from "mongoose";
import {
  createComment as createCommentRepo,
  findCommentsByTask,
  findCommentById,
  deleteComment as deleteCommentRepo,
} from "../repositories/comment.repository.js";
import { findProjectById } from "../repositories/project.repository.js";
import { findTaskById } from "../repositories/task.repository.js";
import { notifyProjectOwner } from "./notification.service.js";
import type { CreateCommentInput } from "../schemas/comment.schema.js";
import { AppError } from "../utils/app-error.js";
import type { IProject } from "../models/project.model.js";
import type { Document } from "mongoose";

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

const getAuthorizedTask = async (
  projectId: string,
  taskId: string,
  userId: string,
): Promise<{ project: IProject; task: any }> => {
  validateObjectId(projectId, "project ID");
  validateObjectId(taskId, "task ID");

  const project = await findProjectById(projectId);

  if (!project) {
    throw new AppError("Project not found", 404, "PROJECT_NOT_FOUND");
  }

  assertProjectAccess(project, userId);

  const task = await findTaskById(taskId);

  if (!task || task.project.toString() !== projectId) {
    throw new AppError("Task not found", 404, "TASK_NOT_FOUND");
  }

  return { project, task };
};

export const createComment = async (
  projectId: string,
  taskId: string,
  userId: string,
  data: CreateCommentInput,
) => {
  const { project, task } = await getAuthorizedTask(projectId, taskId, userId);

  const comment = await createCommentRepo({
    content: data.content,
    task: taskId,
    author: userId,
  });

  await notifyProjectOwner({
    ownerUserId: project.owner.toString(),
    actorId: userId,
    projectId,
    type: "COMMENT_CREATED",
    title: "New comment on a task",
    message: (actorName) =>
      `${actorName} commented on the task "${task.title}" in project "${project.name}".`,
  });

  return comment;
};

export const getTaskComments = async (
  projectId: string,
  taskId: string,
  userId: string,
) => {
  await getAuthorizedTask(projectId, taskId, userId);

  return findCommentsByTask(taskId);
};

export const deleteComment = async (
  projectId: string,
  taskId: string,
  commentId: string,
  userId: string,
) => {
  await getAuthorizedTask(projectId, taskId, userId);

  validateObjectId(commentId, "comment ID");

  const comment = await findCommentById(commentId);

  if (!comment || comment.task.toString() !== taskId) {
    throw new AppError("Comment not found", 404, "COMMENT_NOT_FOUND");
  }

  if (comment.author.toString() !== userId) {
    throw new AppError(
      "You can only delete your own comments",
      403,
      "FORBIDDEN",
    );
  }

  await deleteCommentRepo(commentId);

  return {
    id: comment._id,
  };
};
