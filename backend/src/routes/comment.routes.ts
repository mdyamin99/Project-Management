import { Router } from "express";
import {
  createComment,
  getComments,
  deleteComment,
} from "../controllers/comment.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";
import { asyncHandler } from "../middleware/async-handler.js";

const router = Router();

router.use(authenticate);

router.post("/:projectId/tasks/:taskId/comments", asyncHandler(createComment));

router.get("/:projectId/tasks/:taskId/comments", asyncHandler(getComments));

router.delete(
  "/:projectId/tasks/:taskId/comments/:commentId",
  asyncHandler(deleteComment),
);

export default router;
