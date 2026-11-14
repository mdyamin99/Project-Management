import crypto from "crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  mockFindUserByEmail,
  mockFindUserByEmailWithPassword,
  mockFindUserByEmailWithResetFields,
  mockFindUserById,
  mockFindUserByIdWithEmailVerifyFields,
  mockFindUserByUsername,
  mockCreateUser,
  mockUpdateUserById,
  mockGenerateAccessToken,
  mockSendEmail,
  mockAssertUsableEmail,
} = vi.hoisted(() => ({
  mockFindUserByEmail: vi.fn(),
  mockFindUserByEmailWithPassword: vi.fn(),
  mockFindUserByEmailWithResetFields: vi.fn(),
  mockFindUserById: vi.fn(),
  mockFindUserByIdWithEmailVerifyFields: vi.fn(),
  mockFindUserByUsername: vi.fn(),
  mockCreateUser: vi.fn(),
  mockUpdateUserById: vi.fn(),
  mockGenerateAccessToken: vi.fn(),
  mockSendEmail: vi.fn(),
  mockAssertUsableEmail: vi.fn(),
}));

vi.mock("../repositories/user.repository.js", () => ({
  findUserByEmail: mockFindUserByEmail,
  findUserByEmailWithPassword: mockFindUserByEmailWithPassword,
  findUserByEmailWithResetFields: mockFindUserByEmailWithResetFields,
  findUserById: mockFindUserById,
  findUserByIdWithEmailVerifyFields: mockFindUserByIdWithEmailVerifyFields,
  findUserByUsername: mockFindUserByUsername,
  createUser: mockCreateUser,
  updateUserById: mockUpdateUserById,
}));

vi.mock("../utils/jwt.js", () => ({
  generateAccessToken: mockGenerateAccessToken,
}));

vi.mock("../utils/email.js", () => ({
  sendEmail: mockSendEmail,
}));

vi.mock("../utils/validate-email.js", () => ({
  assertUsableEmail: mockAssertUsableEmail,
}));

vi.mock("bcryptjs", () => ({
  default: {
    hash: vi.fn(),
    compare: vi.fn(),
  },
}));

import bcrypt from "bcryptjs";

import {
  registerUser,
  loginUser,
  verifyEmailService,
  resendVerificationCodeService,
  forgotPasswordService,
  resetPasswordService,
} from "./auth.service.js";

const hashCode = (code: string) =>
  crypto.createHash("sha256").update(code).digest("hex");

describe("Auth Service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockAssertUsableEmail.mockResolvedValue(undefined);
  });

  describe("registerUser", () => {
    const baseInput = {
      name: "Test User",
      username: "testuser",
      email: "test@example.com",
      password: "password123",
    };

    it("should register a new user, send a verification email and return a token", async () => {
      mockFindUserByEmail.mockResolvedValue(null);
      mockFindUserByUsername.mockResolvedValue(null);

      vi.mocked(bcrypt.hash).mockResolvedValue("hashed-password" as never);

      mockCreateUser.mockResolvedValue({
        _id: "user-123",
        name: "Test User",
        username: "testuser",
        email: "test@example.com",
        avatarUrl: null,
        isEmailVerified: false,
      });

      mockUpdateUserById.mockResolvedValue({});
      mockSendEmail.mockResolvedValue(undefined);
      mockGenerateAccessToken.mockReturnValue("test-access-token");

      const result = await registerUser(baseInput);

      expect(mockAssertUsableEmail).toHaveBeenCalledWith("test@example.com");

      expect(bcrypt.hash).toHaveBeenCalledWith("password123", 12);

      expect(mockCreateUser).toHaveBeenCalledWith({
        name: "Test User",
        username: "testuser",
        email: "test@example.com",
        password: "hashed-password",
        isEmailVerified: false,
      });

      expect(result.requiresEmailVerification).toBe(true);
      expect(result.accessToken).toBe("test-access-token");
      expect(result.user).toEqual({
        id: "user-123",
        name: "Test User",
        username: "testuser",
        email: "test@example.com",
        avatarUrl: null,
        isEmailVerified: false,
      });
    });

    it("should store a hashed OTP and email it to the user", async () => {
      mockFindUserByEmail.mockResolvedValue(null);
      mockFindUserByUsername.mockResolvedValue(null);

      vi.mocked(bcrypt.hash).mockResolvedValue("hashed-password" as never);

      mockCreateUser.mockResolvedValue({
        _id: "user-123",
        name: "Test User",
        username: "testuser",
        email: "test@example.com",
        isEmailVerified: false,
      });

      mockUpdateUserById.mockResolvedValue({});
      mockSendEmail.mockResolvedValue(undefined);
      mockGenerateAccessToken.mockReturnValue("token");

      await registerUser(baseInput);

      const emailPayload = mockSendEmail.mock.calls[0][0] as {
        to: string;
        subject: string;
        text: string;
      };

      expect(emailPayload.to).toBe("test@example.com");
      expect(emailPayload.subject).toContain("Verify your email");

      const otpMatch = emailPayload.text.match(/(\d{6})/);
      expect(otpMatch).not.toBeNull();

      const stored = mockUpdateUserById.mock.calls[0][1] as {
        emailVerificationToken: string;
        emailVerificationExpiry: Date;
      };

      expect(stored.emailVerificationToken).toBe(hashCode(otpMatch![1]));
      expect(stored.emailVerificationExpiry).toBeInstanceOf(Date);
    });

    it("should auto-generate a username when it is not provided", async () => {
      mockFindUserByEmail.mockResolvedValue(null);
      mockFindUserByUsername.mockResolvedValue(null);

      vi.mocked(bcrypt.hash).mockResolvedValue("hashed-password" as never);

      mockCreateUser.mockResolvedValue({
        _id: "user-123",
        name: "Test User",
        username: "testuser",
        email: "test@example.com",
        isEmailVerified: false,
      });

      mockUpdateUserById.mockResolvedValue({});
      mockSendEmail.mockResolvedValue(undefined);
      mockGenerateAccessToken.mockReturnValue("token");

      await registerUser({
        name: "Test User",
        email: "test@example.com",
        password: "password123",
      });

      expect(mockFindUserByUsername).toHaveBeenCalledWith("testuser");

      expect(mockCreateUser).toHaveBeenCalledWith(
        expect.objectContaining({ username: "testuser" }),
      );
    });

    it("should reject an invalid email before anything else", async () => {
      mockAssertUsableEmail.mockRejectedValue(
        Object.assign(new Error("typo"), {
          statusCode: 400,
          code: "EMAIL_DOMAIN_TYPO",
        }),
      );

      await expect(registerUser(baseInput)).rejects.toMatchObject({
        statusCode: 400,
        code: "EMAIL_DOMAIN_TYPO",
      });

      expect(mockFindUserByEmail).not.toHaveBeenCalled();
      expect(mockCreateUser).not.toHaveBeenCalled();
    });

    it("should reject duplicate email", async () => {
      mockFindUserByEmail.mockResolvedValue({
        _id: "existing-user",
        email: "test@example.com",
      });

      await expect(registerUser(baseInput)).rejects.toMatchObject({
        statusCode: 409,
        code: "EMAIL_ALREADY_EXISTS",
      });

      expect(mockFindUserByUsername).not.toHaveBeenCalled();
      expect(mockCreateUser).not.toHaveBeenCalled();
      expect(mockSendEmail).not.toHaveBeenCalled();
    });

    it("should reject duplicate username", async () => {
      mockFindUserByEmail.mockResolvedValue(null);
      mockFindUserByUsername.mockResolvedValue({
        _id: "existing-user",
        username: "testuser",
      });

      await expect(registerUser(baseInput)).rejects.toMatchObject({
        statusCode: 409,
        code: "USERNAME_ALREADY_EXISTS",
      });

      expect(mockCreateUser).not.toHaveBeenCalled();
    });
  });

  describe("loginUser", () => {
    it("should login successfully with valid credentials", async () => {
      mockFindUserByEmailWithPassword.mockResolvedValue({
        _id: "user-123",
        name: "Test User",
        username: "testuser",
        email: "test@example.com",
        avatarUrl: null,
        password: "hashed-password",
        isEmailVerified: false,
      });

      vi.mocked(bcrypt.compare).mockResolvedValue(true as never);
      mockGenerateAccessToken.mockReturnValue("test-access-token");

      const result = await loginUser({
        email: "test@example.com",
        password: "password123",
      });

      expect(result.user).toEqual({
        id: "user-123",
        name: "Test User",
        username: "testuser",
        email: "test@example.com",
        avatarUrl: null,
        isEmailVerified: false,
      });

      expect(result.accessToken).toBe("test-access-token");
      expect(result.requiresEmailVerification).toBe(true);

      expect(bcrypt.compare).toHaveBeenCalledWith(
        "password123",
        "hashed-password",
      );

      expect(mockGenerateAccessToken).toHaveBeenCalledWith("user-123");
    });

    it("should reject login when user does not exist", async () => {
      mockFindUserByEmailWithPassword.mockResolvedValue(null);

      await expect(
        loginUser({
          email: "unknown@example.com",
          password: "password123",
        }),
      ).rejects.toMatchObject({
        statusCode: 401,
        code: "INVALID_CREDENTIALS",
      });

      expect(bcrypt.compare).not.toHaveBeenCalled();
      expect(mockGenerateAccessToken).not.toHaveBeenCalled();
    });

    it("should reject login when password is incorrect", async () => {
      mockFindUserByEmailWithPassword.mockResolvedValue({
        _id: "user-123",
        name: "Test User",
        username: "testuser",
        email: "test@example.com",
        password: "hashed-password",
        isEmailVerified: true,
      });

      vi.mocked(bcrypt.compare).mockResolvedValue(false as never);

      await expect(
        loginUser({
          email: "test@example.com",
          password: "wrong-password",
        }),
      ).rejects.toMatchObject({
        statusCode: 401,
        code: "INVALID_CREDENTIALS",
      });

      expect(mockGenerateAccessToken).not.toHaveBeenCalled();
    });

    it("should block password login for OAuth-only accounts", async () => {
      mockFindUserByEmailWithPassword.mockResolvedValue({
        _id: "user-123",
        name: "OAuth User",
        username: "oauthuser",
        email: "oauth@example.com",
        password: null,
        isEmailVerified: true,
      });

      await expect(
        loginUser({
          email: "oauth@example.com",
          password: "password123",
        }),
      ).rejects.toMatchObject({
        statusCode: 400,
        code: "PASSWORD_NOT_SET",
      });

      expect(bcrypt.compare).not.toHaveBeenCalled();
    });
  });

  describe("verifyEmailService", () => {
    it("should verify the email with the correct code", async () => {
      const code = "123456";

      mockFindUserByIdWithEmailVerifyFields.mockResolvedValue({
        _id: "user-123",
        emailVerificationToken: hashCode(code),
        emailVerificationExpiry: new Date(Date.now() + 60_000),
      });

      mockUpdateUserById.mockResolvedValue({
        _id: "user-123",
        name: "Test User",
        username: "testuser",
        email: "test@example.com",
        isEmailVerified: true,
      });

      const result = await verifyEmailService("user-123", code);

      expect(result.isEmailVerified).toBe(true);
      expect(result.user).toMatchObject({
        id: "user-123",
        email: "test@example.com",
        isEmailVerified: true,
      });

      expect(mockUpdateUserById).toHaveBeenCalledWith("user-123", {
        isEmailVerified: true,
        emailVerificationToken: null,
        emailVerificationExpiry: null,
      });
    });

    it("should reject an incorrect code", async () => {
      mockFindUserByIdWithEmailVerifyFields.mockResolvedValue({
        _id: "user-123",
        emailVerificationToken: hashCode("123456"),
        emailVerificationExpiry: new Date(Date.now() + 60_000),
      });

      await expect(
        verifyEmailService("user-123", "999999"),
      ).rejects.toMatchObject({
        statusCode: 400,
        code: "INVALID_CODE",
      });

      expect(mockUpdateUserById).not.toHaveBeenCalled();
    });

    it("should reject an expired code", async () => {
      mockFindUserByIdWithEmailVerifyFields.mockResolvedValue({
        _id: "user-123",
        emailVerificationToken: hashCode("123456"),
        emailVerificationExpiry: new Date(Date.now() - 60_000),
      });

      await expect(
        verifyEmailService("user-123", "123456"),
      ).rejects.toMatchObject({
        statusCode: 400,
        code: "CODE_EXPIRED",
      });
    });

    it("should reject when no verification request exists", async () => {
      mockFindUserByIdWithEmailVerifyFields.mockResolvedValue({
        _id: "user-123",
        emailVerificationToken: null,
        emailVerificationExpiry: null,
      });

      await expect(
        verifyEmailService("user-123", "123456"),
      ).rejects.toMatchObject({
        statusCode: 400,
        code: "NO_VERIFICATION_REQUEST",
      });
    });

    it("should reject for an unknown user", async () => {
      mockFindUserByIdWithEmailVerifyFields.mockResolvedValue(null);

      await expect(
        verifyEmailService("missing-user", "123456"),
      ).rejects.toMatchObject({
        statusCode: 404,
        code: "USER_NOT_FOUND",
      });
    });
  });

  describe("resendVerificationCodeService", () => {
    it("should send a new verification code", async () => {
      mockFindUserById.mockResolvedValue({
        _id: "user-123",
        email: "test@example.com",
        isEmailVerified: false,
      });

      mockUpdateUserById.mockResolvedValue({});
      mockSendEmail.mockResolvedValue(undefined);

      const result = await resendVerificationCodeService("user-123");

      expect(result).toEqual({ nextStep: "VERIFY_CODE" });
      expect(mockSendEmail).toHaveBeenCalledTimes(1);
      expect(mockUpdateUserById).toHaveBeenCalledTimes(1);
    });

    it("should reject when the email is already verified", async () => {
      mockFindUserById.mockResolvedValue({
        _id: "user-123",
        email: "test@example.com",
        isEmailVerified: true,
      });

      await expect(
        resendVerificationCodeService("user-123"),
      ).rejects.toMatchObject({
        statusCode: 400,
        code: "EMAIL_ALREADY_VERIFIED",
      });

      expect(mockSendEmail).not.toHaveBeenCalled();
    });
  });

  describe("forgotPasswordService", () => {
    it("should send a reset code to an existing user", async () => {
      mockFindUserByEmail.mockResolvedValue({
        _id: "user-123",
        email: "test@example.com",
      });

      mockUpdateUserById.mockResolvedValue({});
      mockSendEmail.mockResolvedValue(undefined);

      const result = await forgotPasswordService("test@example.com");

      expect(result).toEqual({ sent: true });

      const emailPayload = mockSendEmail.mock.calls[0][0] as { text: string };
      expect(emailPayload.text).toContain("reset code");

      const stored = mockUpdateUserById.mock.calls[0][1] as {
        forgotPasswordToken: string;
      };

      const otpMatch = emailPayload.text.match(/(\d{6})/);
      expect(stored.forgotPasswordToken).toBe(hashCode(otpMatch![1]));
    });

    it("should return the same response for an unknown email", async () => {
      mockFindUserByEmail.mockResolvedValue(null);

      const result = await forgotPasswordService("unknown@example.com");

      expect(result).toEqual({ sent: true });
      expect(mockSendEmail).not.toHaveBeenCalled();
    });
  });

  describe("resetPasswordService", () => {
    const resetInput = {
      email: "test@example.com",
      code: "123456",
      password: "new-password123",
    };

    it("should reset the password with the correct code", async () => {
      mockFindUserByEmailWithResetFields.mockResolvedValue({
        _id: "user-123",
        email: "test@example.com",
        forgotPasswordToken: hashCode("123456"),
        forgotPasswordExpiry: new Date(Date.now() + 60_000),
      });

      vi.mocked(bcrypt.hash).mockResolvedValue("new-hashed-password" as never);
      mockUpdateUserById.mockResolvedValue({ _id: "user-123" });

      const result = await resetPasswordService(resetInput);

      expect(result).toEqual({ reset: true });

      expect(bcrypt.hash).toHaveBeenCalledWith("new-password123", 12);

      expect(mockUpdateUserById).toHaveBeenCalledWith("user-123", {
        password: "new-hashed-password",
        forgotPasswordToken: null,
        forgotPasswordExpiry: null,
      });
    });

    it("should reject an incorrect code", async () => {
      mockFindUserByEmailWithResetFields.mockResolvedValue({
        _id: "user-123",
        email: "test@example.com",
        forgotPasswordToken: hashCode("654321"),
        forgotPasswordExpiry: new Date(Date.now() + 60_000),
      });

      await expect(resetPasswordService(resetInput)).rejects.toMatchObject({
        statusCode: 400,
        code: "INVALID_CODE",
      });

      expect(mockUpdateUserById).not.toHaveBeenCalled();
    });

    it("should reject an expired code", async () => {
      mockFindUserByEmailWithResetFields.mockResolvedValue({
        _id: "user-123",
        email: "test@example.com",
        forgotPasswordToken: hashCode("123456"),
        forgotPasswordExpiry: new Date(Date.now() - 60_000),
      });

      await expect(resetPasswordService(resetInput)).rejects.toMatchObject({
        statusCode: 400,
        code: "CODE_EXPIRED",
      });
    });

    it("should reject for an email without a reset request", async () => {
      mockFindUserByEmailWithResetFields.mockResolvedValue(null);

      await expect(resetPasswordService(resetInput)).rejects.toMatchObject({
        statusCode: 400,
        code: "INVALID_RESET_CODE",
      });
    });
  });
});
