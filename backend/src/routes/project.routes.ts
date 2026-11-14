import { Router } from "express";

import {
  createProject,
  getAllProjects,
  getProject,
  updateProject,
  deleteProject,
  addProjectMember,
  removeProjectMember,
} from "../controllers/project.controller.js";

import { authenticate } from "../middleware/auth.middleware.js";
import { asyncHandler } from "../middleware/async-handler.js";

const router = Router();

router.use(authenticate);

router.post("/", asyncHandler(createProject));

router.get("/", asyncHandler(getAllProjects));

router.get("/:projectId", asyncHandler(getProject));

router.patch("/:projectId", asyncHandler(updateProject));

router.delete("/:projectId", asyncHandler(deleteProject));

router.post("/:projectId/members", asyncHandler(addProjectMember));

router.delete("/:projectId/members", asyncHandler(removeProjectMember));

export default router;
