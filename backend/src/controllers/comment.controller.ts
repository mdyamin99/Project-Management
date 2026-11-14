import { Request, Response } from "express";
import {
  createComment as createCommentService,
  getTaskComments,
  deleteComment as deleteCommentService,
} from "../services/comment.service.js";
import { createCommentSchema } from "../schemas/comment.schema.js";
import { AppError } from "../utils/app-error.js";

type TaskParams = {
  projectId: string;
  taskId: string;
};

type CommentParams = {
  projectId: string;
  taskId: string;
  commentId: string;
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

export const createComment = async (
  req: Request<TaskParams>,
  res: Response,
) => {
  const userId = getAuthenticatedUserId(req);
  const validatedData = createCommentSchema.parse(req.body);

  const comment = await createCommentService(
    req.params.projectId,
    req.params.taskId,
    userId,
    validatedData,
  );

  return res.status(201).json({
    success: true,
    message: "Comment created successfully",
    data: comment,
  });
};

export const getComments = async (req: Request<TaskParams>, res: Response) => {
  const userId = getAuthenticatedUserId(req);

  const comments = await getTaskComments(
    req.params.projectId,
    req.params.taskId,
    userId,
  );

  return res.status(200).json({
    success: true,
    message: "Comments retrieved successfully",
    data: comments,
  });
};

export const deleteComment = async (
  req: Request<CommentParams>,
  res: Response,
) => {
  const userId = getAuthenticatedUserId(req);

  const result = await deleteCommentService(
    req.params.projectId,
    req.params.taskId,
    req.params.commentId,
    userId,
  );

  return res.status(200).json({
    success: true,
    message: "Comment deleted successfully",
    data: result,
  });
};
