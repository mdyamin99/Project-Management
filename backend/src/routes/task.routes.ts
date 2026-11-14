import { Router } from "express";

import {
  createTask,
  getProjectTasks,
  getTask,
  updateTask,
  deleteTask,
} from "../controllers/task.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";
import { asyncHandler } from "../middleware/async-handler.js";

const router = Router();

router.use(authenticate);

router.post("/projects/:projectId/tasks", asyncHandler(createTask));

router.get("/projects/:projectId/tasks", asyncHandler(getProjectTasks));

router.get("/projects/:projectId/tasks/:taskId", asyncHandler(getTask));

router.patch("/projects/:projectId/tasks/:taskId", asyncHandler(updateTask));

router.delete("/projects/:projectId/tasks/:taskId", asyncHandler(deleteTask));

export default router;
