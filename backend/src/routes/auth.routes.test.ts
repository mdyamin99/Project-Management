import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockSendEmail } = vi.hoisted(() => ({
  mockSendEmail: vi.fn(),
}));

vi.mock("../utils/email.js", () => ({
  sendEmail: mockSendEmail,
}));

import app from "../app.js";

const uniqueSuffix = () => Math.random().toString(36).slice(2, 8);

const registerPayload = (overrides: Record<string, string> = {}) => {
  const unique = uniqueSuffix();

  return {
    name: "Integration User",
    username: `integration${unique}`,
    email: `integration${unique}@example.com`,
    password: "Password123!",
    ...overrides,
  };
};

const registerUser = async (overrides: Record<string, string> = {}) => {
  const payload = registerPayload(overrides);

  const response = await request(app)
    .post("/api/auth/register")
    .send(payload);

  return { response, payload };
};

const extractOtp = () => {
  const calls = vi.mocked(mockSendEmail).mock.calls;

  const text = (calls[calls.length - 1][0] as { text: string }).text;

  const match = text.match(/(\d{6})/);

  if (!match) {
    throw new Error("No OTP found in the latest email");
  }

  return match[1];
};

describe("Auth API", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should register a new user", async () => {
    const { response, payload } = await registerUser();

    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);

    expect(response.body.data.user).toMatchObject({
      name: "Integration User",
      username: payload.username,
      email: payload.email,
      avatarUrl: null,
      isEmailVerified: false,
    });

    expect(typeof response.body.data.accessToken).toBe("string");
    expect(response.body.data.requiresEmailVerification).toBe(true);

    expect(response.body.data.user.password).toBeUndefined();

    expect(mockSendEmail).toHaveBeenCalledTimes(1);
  });

  it("should reject duplicate email registration", async () => {
    const { payload } = await registerUser();

    const response = await request(app)
      .post("/api/auth/register")
      .send(registerPayload({ email: payload.email }));

    expect(response.status).toBe(409);
    expect(response.body.success).toBe(false);
    expect(response.body.error.code).toBe("EMAIL_ALREADY_EXISTS");
  });

  it("should reject invalid registration data", async () => {
    const response = await request(app)
      .post("/api/auth/register")
      .send(registerPayload({ password: "short" }));

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("should reject a typo email domain like gmial.com", async () => {
    const response = await request(app)
      .post("/api/auth/register")
      .send(registerPayload({ email: "someone@gmial.com" }));

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("EMAIL_DOMAIN_TYPO");
  });

  it("should login an existing user", async () => {
    const { payload } = await registerUser();

    const response = await request(app).post("/api/auth/login").send({
      email: payload.email,
      password: payload.password,
    });

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);

    expect(typeof response.body.data.accessToken).toBe("string");

    expect(response.body.data.user).toMatchObject({
      email: payload.email,
      username: payload.username,
      name: "Integration User",
      isEmailVerified: false,
    });

    expect(response.body.data.user.password).toBeUndefined();
  });

  it("should reject login with an incorrect password", async () => {
    const { payload } = await registerUser();

    const response = await request(app).post("/api/auth/login").send({
      email: payload.email,
      password: "wrong-password",
    });

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe("INVALID_CREDENTIALS");
  });

  it("should reject login for an unknown email", async () => {
    const response = await request(app).post("/api/auth/login").send({
      email: `missing${uniqueSuffix()}@example.com`,
      password: "Password123!",
    });

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe("INVALID_CREDENTIALS");
  });

  it("should return the authenticated user from /me", async () => {
    const { response: registerResponse, payload } = await registerUser();

    const token = registerResponse.body.data.accessToken;

    const response = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(200);

    expect(response.body.data.user).toMatchObject({
      email: payload.email,
      username: payload.username,
      name: "Integration User",
      isEmailVerified: false,
    });

    expect(response.body.data.user.preferences).toEqual({
      pushNotifications: true,
      emailUpdates: true,
    });

    expect(response.body.data.user.password).toBeUndefined();
  });

  it("should reject /me without authentication", async () => {
    const response = await request(app).get("/api/auth/me");

    expect(response.status).toBe(401);
    expect(response.body.success).toBe(false);
  });

  it("should verify the email with the OTP from the email", async () => {
    const { response: registerResponse, payload } = await registerUser();

    const token = registerResponse.body.data.accessToken;
    const code = extractOtp();

    const response = await request(app)
      .post("/api/auth/verify-email")
      .set("Authorization", `Bearer ${token}`)
      .send({ code });

    expect(response.status).toBe(200);
    expect(response.body.data.isEmailVerified).toBe(true);

    const meResponse = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${token}`);

    expect(meResponse.body.data.user.isEmailVerified).toBe(true);
    expect(meResponse.body.data.user.email).toBe(payload.email);
  });

  it("should reject an incorrect verification code", async () => {
    const { response: registerResponse } = await registerUser();

    const token = registerResponse.body.data.accessToken;

    const response = await request(app)
      .post("/api/auth/verify-email")
      .set("Authorization", `Bearer ${token}`)
      .send({ code: "999999" });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("INVALID_CODE");
  });

  it("should resend a working verification code", async () => {
    const { response: registerResponse } = await registerUser();

    const token = registerResponse.body.data.accessToken;

    const resendResponse = await request(app)
      .post("/api/auth/resend-verification")
      .set("Authorization", `Bearer ${token}`);

    expect(resendResponse.status).toBe(200);
    expect(mockSendEmail).toHaveBeenCalledTimes(2);

    const response = await request(app)
      .post("/api/auth/verify-email")
      .set("Authorization", `Bearer ${token}`)
      .send({ code: extractOtp() });

    expect(response.status).toBe(200);
    expect(response.body.data.isEmailVerified).toBe(true);
  });

  it("should return the same response for forgot-password with an unknown email", async () => {
    const response = await request(app).post("/api/auth/forgot-password").send({
      email: `missing${uniqueSuffix()}@example.com`,
    });

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(mockSendEmail).not.toHaveBeenCalled();
  });

  it("should reset the password using the emailed code", async () => {
    const { payload } = await registerUser();

    const forgotResponse = await request(app)
      .post("/api/auth/forgot-password")
      .send({ email: payload.email });

    expect(forgotResponse.status).toBe(200);

    const code = extractOtp();

    const resetResponse = await request(app)
      .post("/api/auth/reset-password")
      .send({
        email: payload.email,
        code,
        password: "brand-new-password1",
      });

    expect(resetResponse.status).toBe(200);

    const loginWithNewPassword = await request(app)
      .post("/api/auth/login")
      .send({ email: payload.email, password: "brand-new-password1" });

    expect(loginWithNewPassword.status).toBe(200);

    const loginWithOldPassword = await request(app)
      .post("/api/auth/login")
      .send({ email: payload.email, password: payload.password });

    expect(loginWithOldPassword.status).toBe(401);
  });

  it("should reject reset-password with a wrong code", async () => {
    const { payload } = await registerUser();

    await request(app)
      .post("/api/auth/forgot-password")
      .send({ email: payload.email });

    const response = await request(app)
      .post("/api/auth/reset-password")
      .send({
        email: payload.email,
        code: "999999",
        password: "brand-new-password1",
      });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("INVALID_CODE");
  });
});
