import { Router } from "express";

import {
  listNotifications,
  readNotification,
  readAllNotifications,
  updatePreferences,
} from "../controllers/notification.controller.js";

import { authenticate } from "../middleware/auth.middleware.js";
import { asyncHandler } from "../middleware/async-handler.js";

const router = Router();

router.use(authenticate);

router.get("/", asyncHandler(listNotifications));

router.patch("/preferences", asyncHandler(updatePreferences));

router.patch("/read-all", asyncHandler(readAllNotifications));

router.patch("/:notificationId/read", asyncHandler(readNotification));

export default router;
