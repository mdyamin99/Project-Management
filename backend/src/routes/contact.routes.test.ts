import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../utils/email.js", () => ({
  sendEmail: vi.fn(),
}));

vi.mock("express-rate-limit", () => ({
  default: () => (_req: unknown, _res: unknown, next: () => void) => next(),
}));

import app from "../app.js";
import { sendEmail } from "../utils/email.js";

const mockSendEmail = vi.mocked(sendEmail);

const payload = {
  name: "Jane Doe",
  email: "jane@company.com",
  subject: "Pricing question",
  message: "We would like to know more about your enterprise plan.",
};

describe("Contact API", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("sends the message by email and returns 201", async () => {
    const response = await request(app).post("/api/contact").send(payload);

    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);
    expect(response.body.message).toMatch(/message received/i);

    expect(mockSendEmail).toHaveBeenCalledTimes(1);

    const emailInput = mockSendEmail.mock.calls[0][0];

    expect(emailInput.to).toBeTruthy();
    expect(emailInput.subject).toContain("Pricing question");
    expect(emailInput.replyTo).toBe("jane@company.com");
    expect(emailInput.text).toContain("Jane Doe");
    expect(emailInput.text).toContain("jane@company.com");
    expect(emailInput.text).toContain("We would like to know more");
  });

  it("trims and lowercases the submitted email", async () => {
    await request(app)
      .post("/api/contact")
      .send({ ...payload, email: "  Jane@Company.COM  " });

    const emailInput = mockSendEmail.mock.calls[0][0];

    expect(emailInput.text).toContain("Email: jane@company.com");
  });

  it("returns 400 when required fields are missing", async () => {
    const response = await request(app).post("/api/contact").send({});

    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
    expect(mockSendEmail).not.toHaveBeenCalled();
  });

  it("returns 400 for an invalid email", async () => {
    const response = await request(app)
      .post("/api/contact")
      .send({ ...payload, email: "not-an-email" });

    expect(response.status).toBe(400);
    expect(mockSendEmail).not.toHaveBeenCalled();
  });

  it("returns 400 when the message is too short", async () => {
    const response = await request(app)
      .post("/api/contact")
      .send({ ...payload, message: "Too short" });

    expect(response.status).toBe(400);
    expect(response.body.error.details.fieldErrors.message).toBeDefined();
    expect(mockSendEmail).not.toHaveBeenCalled();
  });

  it("returns 400 when the message is too long", async () => {
    const response = await request(app)
      .post("/api/contact")
      .send({ ...payload, message: "x".repeat(5001) });

    expect(response.status).toBe(400);
    expect(mockSendEmail).not.toHaveBeenCalled();
  });
});
