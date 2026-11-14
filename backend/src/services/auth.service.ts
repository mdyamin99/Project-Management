import crypto from "crypto";
import bcrypt from "bcryptjs";
import { generateAccessToken } from "../utils/jwt.js";
import { sendEmail } from "../utils/email.js";
import { assertUsableEmail } from "../utils/validate-email.js";

import {
  createUser,
  findUserByEmail,
  findUserByEmailWithPassword,
  findUserByEmailWithResetFields,
  findUserById,
  findUserByIdWithEmailVerifyFields,
  findUserByUsername,
  updateUserById,
} from "../repositories/user.repository.js";

import { AppError } from "../utils/app-error.js";

const EMAIL_VERIFY_TTL_MIN = Number(process.env.EMAIL_VERIFY_TTL_MIN || 1);
const RESET_TTL_MIN = Number(process.env.PASSWORD_RESET_TTL_MIN || 10);

function generateCode() {
  return String(Math.floor(100000 + Math.random() * 900000)); // 6-digit
}

function hashCode(code: string) {
  return crypto.createHash("sha256").update(code).digest("hex");
}

function toSafeUser(user: any) {
  return {
    id: String(user._id),
    name: user.name,
    username: user.username,
    email: user.email,
    isEmailVerified: user.isEmailVerified,
    createdAt: user.createdAt,
  };
}

async function generateUniqueUsername({ name, email }: any) {
  const base = String(name || email.split("@")[0] || "user")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "")
    .slice(0, 20);

  let candidate = base;
  let i = 0;

  while (i < 50) {
    const exists = await findUserByUsername(candidate);
    if (!exists) return candidate;

    i += 1;
    candidate = `${base}${Math.floor(100 + Math.random() * 900)}`.slice(0, 30);
  }

  throw new AppError(
    "Failed to generate username",
    500,
    "USERNAME_GENERATION_FAILED",
  );
}

export const registerUser = async (data: any) => {
  const email = String(data.email).trim().toLowerCase();
  const name = String(data.name).trim();

  await assertUsableEmail(email);

  const existingEmail = await findUserByEmail(email);
  if (existingEmail) {
    throw new AppError("Email already exists", 409, "EMAIL_ALREADY_EXISTS");
  }

  const username = data.username
    ? String(data.username).trim().toLowerCase()
    : await generateUniqueUsername({ name, email });

  const existingUsername = await findUserByUsername(username);
  if (existingUsername) {
    throw new AppError(
      "Username already exists",
      409,
      "USERNAME_ALREADY_EXISTS",
    );
  }

  const hashedPassword = await bcrypt.hash(String(data.password), 12);

  const user = await createUser({
    name,
    username,
    email,
    password: hashedPassword,
    isEmailVerified: false,
  });

  const code = generateCode();
  const codeHash = hashCode(code);
  const expiry = new Date(Date.now() + EMAIL_VERIFY_TTL_MIN * 60 * 1000);

  await updateUserById(String(user._id), {
    emailVerificationToken: codeHash,
    emailVerificationExpiry: expiry,
  });

  await sendEmail({
    to: email,
    subject: "ProjectFlow: Verify your email",
    text: `Your verification code is: ${code}\nThis code will expire in ${EMAIL_VERIFY_TTL_MIN} minutes.`,
  });

  const accessToken = generateAccessToken(String(user._id));

  return {
    user: {
      id: user._id.toString(),
      name: user.name,
      username: user.username,
      email: user.email,
      avatarUrl: user.avatarUrl ?? null, // ✅ add
      isEmailVerified: user.isEmailVerified,
    },
    accessToken,
    requiresEmailVerification: true,
  };
};

export const loginUser = async (data: any) => {
  const email = String(data.email).trim().toLowerCase();
  const user = await findUserByEmailWithPassword(email);

  if (!user) {
    throw new AppError("Invalid email or password", 401, "INVALID_CREDENTIALS");
  }

  const hashedPassword = (user as any).password as string | null | undefined;

  if (!hashedPassword) {
    throw new AppError(
      "This account uses social login. Please sign in with Google/GitHub/LinkedIn.",
      400,
      "PASSWORD_NOT_SET",
    );
  }

  const passwordMatches = await bcrypt.compare(
    String(data.password),
    hashedPassword,
  );

  if (!passwordMatches) {
    throw new AppError("Invalid email or password", 401, "INVALID_CREDENTIALS");
  }

  const accessToken = generateAccessToken(String(user._id));

  return {
    user: {
      id: user._id.toString(),
      name: user.name,
      username: user.username,
      email: user.email,
      avatarUrl: user.avatarUrl ?? null, // ✅ add
      isEmailVerified: user.isEmailVerified,
    },
    accessToken,
    requiresEmailVerification: !user.isEmailVerified,
  };
};

export const verifyEmailService = async (userId: string, code: string) => {
  const user = await findUserByIdWithEmailVerifyFields(userId);
  if (!user) throw new AppError("User not found", 404, "USER_NOT_FOUND");

  const codeHash = (user as any).emailVerificationToken as string | null;
  const expiry = (user as any).emailVerificationExpiry as Date | null;

  if (!codeHash || !expiry) {
    throw new AppError(
      "No verification request found",
      400,
      "NO_VERIFICATION_REQUEST",
    );
  }

  if (new Date(expiry).getTime() < Date.now()) {
    throw new AppError("Code expired", 400, "CODE_EXPIRED");
  }

  const incomingHash = hashCode(code.trim());
  if (incomingHash !== codeHash) {
    throw new AppError("Invalid code", 400, "INVALID_CODE");
  }

  const updated = await updateUserById(userId, {
    isEmailVerified: true,
    emailVerificationToken: null,
    emailVerificationExpiry: null,
  });

  if (!updated) {
    throw new AppError("User not found", 404, "USER_NOT_FOUND");
  }

  return { user: toSafeUser(updated), isEmailVerified: true };
};

export const resendVerificationCodeService = async (userId: string) => {
  const user = await findUserById(userId);
  if (!user) throw new AppError("User not found", 404, "USER_NOT_FOUND");

  if (user.isEmailVerified) {
    throw new AppError("Email already verified", 400, "EMAIL_ALREADY_VERIFIED");
  }

  const code = generateCode();
  const codeHash = hashCode(code);
  const expiry = new Date(Date.now() + EMAIL_VERIFY_TTL_MIN * 60 * 1000);

  await updateUserById(userId, {
    emailVerificationToken: codeHash,
    emailVerificationExpiry: expiry,
  });

  await sendEmail({
    to: user.email,
    subject: "ProjectFlow: Verify your email",
    text: `Your verification code is: ${code}\nThis code will expire in ${EMAIL_VERIFY_TTL_MIN} minutes.`,
  });

  return { nextStep: "VERIFY_CODE" as const };
};

export const forgotPasswordService = async (email: string) => {
  const user = await findUserByEmail(email);

  if (!user) return { sent: true };

  const code = generateCode();
  const codeHash = hashCode(code);
  const expiry = new Date(Date.now() + RESET_TTL_MIN * 60 * 1000);

  await updateUserById(String(user._id), {
    forgotPasswordToken: codeHash,
    forgotPasswordExpiry: expiry,
  });

  await sendEmail({
    to: user.email,
    subject: "ProjectFlow: Reset your password",
    text:
      `Your password reset code is: ${code}\n` +
      `This code will expire in ${RESET_TTL_MIN} minutes.\n` +
      `If you didn't request this, you can safely ignore this email.`,
  });

  return { sent: true };
};

export const resetPasswordService = async (data: {
  email: string;
  code: string;
  password: string;
}) => {
  const user = await findUserByEmailWithResetFields(data.email);

  if (!user) {
    throw new AppError("Invalid or expired code", 400, "INVALID_RESET_CODE");
  }

  const codeHash = (user as any).forgotPasswordToken as string | null;
  const expiry = (user as any).forgotPasswordExpiry as Date | null;

  if (!codeHash || !expiry) {
    throw new AppError("Invalid or expired code", 400, "INVALID_RESET_CODE");
  }

  if (new Date(expiry).getTime() < Date.now()) {
    throw new AppError("Code expired", 400, "CODE_EXPIRED");
  }

  if (hashCode(data.code.trim()) !== codeHash) {
    throw new AppError("Invalid code", 400, "INVALID_CODE");
  }

  const hashedPassword = await bcrypt.hash(String(data.password), 12);

  const updated = await updateUserById(String(user._id), {
    password: hashedPassword,
    forgotPasswordToken: null,
    forgotPasswordExpiry: null,
  });

  if (!updated) {
    throw new AppError("User not found", 404, "USER_NOT_FOUND");
  }

  return { reset: true };
};
