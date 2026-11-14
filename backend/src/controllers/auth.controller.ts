import { Response } from "express";
import type { Request } from "express";

import {
  registerUser,
  loginUser,
  verifyEmailService,
  resendVerificationCodeService,
  forgotPasswordService,
  resetPasswordService,
} from "../services/auth.service.js";

import {
  registerSchema,
  loginSchema,
  verifyEmailSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
} from "../schemas/auth.schema.js";

import {
  findUserById,
  updateUserById,
} from "../repositories/user.repository.js";

import { AppError } from "../utils/app-error.js";

const toSafeUser = (u: any) => ({
  id: String(u._id),
  name: u.name,
  username: u.username,
  email: u.email,
  avatarUrl: u.avatarUrl ?? null,
  isEmailVerified: u.isEmailVerified,
  preferences: {
    pushNotifications: u.preferences?.pushNotifications !== false,
    emailUpdates: u.preferences?.emailUpdates !== false,
  },
  createdAt: u.createdAt,
});

export const register = async (req: Request, res: Response) => {
  const validatedData = registerSchema.parse(req.body);

  const user = await registerUser(validatedData);

  return res.status(201).json({
    success: true,
    message: "User registered successfully",
    data: user,
  });
};

export const login = async (req: Request, res: Response) => {
  const validatedData = loginSchema.parse(req.body);

  const result = await loginUser(validatedData);

  return res.status(200).json({
    success: true,
    message: "Login successful",
    data: result,
  });
};

export const getMe = async (req: Request, res: Response) => {
  if (!req.user) {
    throw new AppError(
      "Authentication required",
      401,
      "AUTHENTICATION_REQUIRED",
    );
  }

  const user = await findUserById(req.user.id);

  if (!user) {
    throw new AppError("User not found", 404, "USER_NOT_FOUND");
  }

  return res.status(200).json({
    success: true,
    message: "User profile retrieved successfully",
    data: {
      user: toSafeUser(user),
    },
  });
};

export const verifyEmail = async (req: Request, res: Response) => {
  if (!req.user) {
    throw new AppError(
      "Authentication required",
      401,
      "AUTHENTICATION_REQUIRED",
    );
  }

  const validated = verifyEmailSchema.parse(req.body);
  const result = await verifyEmailService(req.user.id, validated.code);

  return res.status(200).json({
    success: true,
    message: "Email verified successfully",
    data: result,
  });
};

export const resendVerificationCode = async (req: Request, res: Response) => {
  if (!req.user) {
    throw new AppError(
      "Authentication required",
      401,
      "AUTHENTICATION_REQUIRED",
    );
  }

  await resendVerificationCodeService(req.user.id);

  return res.status(200).json({
    success: true,
    message: "Verification code resent to your email",
    data: null,
  });
};

export const updateAvatar = async (req: Request, res: Response) => {
  if (!req.user) {
    throw new AppError(
      "Authentication required",
      401,
      "AUTHENTICATION_REQUIRED",
    );
  }

  const file = (req as any).file as Express.Multer.File | undefined;
  if (!file) {
    throw new AppError("Avatar file is required", 400, "AVATAR_REQUIRED");
  }

  const avatarUrl = `/uploads/avatars/${file.filename}`;

  const updated = await updateUserById(req.user.id, { avatarUrl });
  if (!updated) throw new AppError("User not found", 404, "USER_NOT_FOUND");

  return res.status(200).json({
    success: true,
    message: "Profile picture updated",
    data: { user: toSafeUser(updated) },
  });
};

export const updateMe = async (req: Request, res: Response) => {
  if (!req.user) {
    throw new AppError(
      "Authentication required",
      401,
      "AUTHENTICATION_REQUIRED",
    );
  }

  const name = String(req.body?.name || "").trim();
  if (name.length < 2) {
    throw new AppError(
      "Name must be at least 2 characters",
      400,
      "INVALID_NAME",
    );
  }

  const updated = await updateUserById(req.user.id, { name });
  if (!updated) throw new AppError("User not found", 404, "USER_NOT_FOUND");

  return res.status(200).json({
    success: true,
    message: "Profile updated successfully",
    data: { user: toSafeUser(updated) },
  });
};

export const forgotPassword = async (req: Request, res: Response) => {
  const validated = forgotPasswordSchema.parse(req.body);

  await forgotPasswordService(validated.email);

  return res.status(200).json({
    success: true,
    message: "If an account exists for that email, a reset code has been sent",
    data: null,
  });
};

export const resetPassword = async (req: Request, res: Response) => {
  const validated = resetPasswordSchema.parse(req.body);

  await resetPasswordService(validated);

  return res.status(200).json({
    success: true,
    message: "Password updated successfully",
    data: null,
  });
};
