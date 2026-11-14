import { Router } from "express";
import passport from "passport";

import {
  getMe,
  login,
  register,
  updateAvatar,
  updateMe,
  verifyEmail,
  resendVerificationCode,
  forgotPassword,
  resetPassword,
} from "../controllers/auth.controller.js";
import { oauthFailure, oauthSuccess } from "../controllers/oauth.controller.js";
import {
  linkedInCallback,
  startLinkedIn,
} from "../controllers/linkedin.controller.js";

import { asyncHandler } from "../middleware/async-handler.js";
import { authenticate } from "../middleware/auth.middleware.js";
import { uploadAvatar } from "../middleware/upload-avatar.middleware.js";

const router = Router();

router.post("/register", asyncHandler(register));
router.post("/login", asyncHandler(login));

router.post("/forgot-password", asyncHandler(forgotPassword));
router.post("/reset-password", asyncHandler(resetPassword));

router.post("/verify-email", authenticate, asyncHandler(verifyEmail));
router.post(
  "/resend-verification",
  authenticate,
  asyncHandler(resendVerificationCode),
);

router.get("/me", authenticate, asyncHandler(getMe));
router.patch("/me", authenticate, asyncHandler(updateMe));
router.patch(
  "/me/avatar",
  authenticate,
  uploadAvatar.single("avatar"),
  asyncHandler(updateAvatar),
);

router.get(
  "/google",
  passport.authenticate("google", {
    scope: ["profile", "email"],
    session: false,
  }),
);
router.get(
  "/google/callback",
  passport.authenticate("google", {
    session: false,
    failureRedirect: "/api/auth/oauth/failure",
  }),
  asyncHandler(oauthSuccess),
);

router.get(
  "/github",
  passport.authenticate("github", { scope: ["user:email"], session: false }),
);
router.get(
  "/github/callback",
  passport.authenticate("github", {
    session: false,
    failureRedirect: "/api/auth/oauth/failure",
  }),
  asyncHandler(oauthSuccess),
);

router.get("/linkedin", asyncHandler(startLinkedIn));
router.get("/linkedin/callback", asyncHandler(linkedInCallback));

router.get("/oauth/failure", asyncHandler(oauthFailure));

export default router;
