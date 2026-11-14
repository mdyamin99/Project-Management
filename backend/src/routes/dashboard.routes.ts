import { Router } from "express";

import { getSummary } from "../controllers/dashboard.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";
import { asyncHandler } from "../middleware/async-handler.js";

const router = Router();

router.use(authenticate);

router.get("/summary", asyncHandler(getSummary));

export default router;
