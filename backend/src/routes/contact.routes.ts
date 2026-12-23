import { Router } from "express";
import { rateLimit } from "express-rate-limit";

import { submitContact } from "../controllers/contact.controller.js";
import { asyncHandler } from "../middleware/async-handler.js";

const router = Router();

const contactLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: Number(process.env.CONTACT_RATE_LIMIT || 5),
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many contact requests, please try again later",
    error: {
      code: "RATE_LIMIT_EXCEEDED",
    },
  },
});

router.post("/", contactLimiter, asyncHandler(submitContact));

export default router;
