import { afterEach, describe, expect, it, vi } from "vitest";

const { mockSendMail, mockCreateTransport } = vi.hoisted(() => {
  const mockSendMail = vi.fn();

  return {
    mockSendMail,
    mockCreateTransport: vi.fn(() => ({ sendMail: mockSendMail })),
  };
});

vi.mock("nodemailer", () => ({
  default: {
    createTransport: mockCreateTransport,
  },
}));

const loadSendEmail = async (env: Record<string, string>) => {
  vi.resetModules();

  for (const [key, value] of Object.entries(env)) {
    vi.stubEnv(key, value);
  }

  const module = await import("./email.js");

  return module.sendEmail;
};

describe("email util", () => {
  afterEach(() => {
    vi.clearAllMocks();
    vi.unstubAllEnvs();
  });

  it("should fall back to console logging when SMTP is not configured", async () => {
    const sendEmail = await loadSendEmail({
      SMTP_HOST: "",
      SMTP_USER: "",
      SMTP_PASS: "",
    });

    const logSpy = vi.spyOn(console, "log").mockImplementation(() => {});

    await sendEmail({
      to: "someone@example.com",
      subject: "Hello",
      text: "Body text",
    });

    expect(logSpy).toHaveBeenCalledWith("To:", "someone@example.com");
    expect(logSpy).toHaveBeenCalledWith("Subject:", "Hello");
    expect(logSpy).toHaveBeenCalledWith("Body text");

    expect(mockCreateTransport).not.toHaveBeenCalled();
    expect(mockSendMail).not.toHaveBeenCalled();

    logSpy.mockRestore();
  });

  it("should create a transport and send mail when SMTP is configured", async () => {
    const sendEmail = await loadSendEmail({
      SMTP_HOST: "smtp.example.com",
      SMTP_PORT: "587",
      SMTP_SECURE: "false",
      SMTP_USER: "bot@example.com",
      SMTP_PASS: "secret",
      SMTP_FROM: "ProjectFlow <bot@example.com>",
    });

    await sendEmail({
      to: "user@example.com",
      subject: "Verify your email",
      text: "Your code is 123456",
      html: "<p>Your code is 123456</p>",
    });

    expect(mockCreateTransport).toHaveBeenCalledWith({
      host: "smtp.example.com",
      port: 587,
      secure: false,
      auth: { user: "bot@example.com", pass: "secret" },
    });

    expect(mockSendMail).toHaveBeenCalledWith({
      from: "ProjectFlow <bot@example.com>",
      to: "user@example.com",
      subject: "Verify your email",
      text: "Your code is 123456",
      html: "<p>Your code is 123456</p>",
    });
  });

  it("should mark port 465 as secure automatically", async () => {
    const sendEmail = await loadSendEmail({
      SMTP_HOST: "smtp.example.com",
      SMTP_PORT: "465",
      SMTP_SECURE: "false",
      SMTP_USER: "bot@example.com",
      SMTP_PASS: "secret",
      SMTP_FROM: "bot@example.com",
    });

    await sendEmail({
      to: "user@example.com",
      subject: "Hi",
      text: "Hello",
    });

    expect(mockCreateTransport).toHaveBeenCalledWith(
      expect.objectContaining({ secure: true }),
    );
  });

  it("should fall back to SMTP_USER as the from address when SMTP_FROM is missing", async () => {
    const sendEmail = await loadSendEmail({
      SMTP_HOST: "smtp.example.com",
      SMTP_PORT: "587",
      SMTP_SECURE: "",
      SMTP_USER: "bot@example.com",
      SMTP_PASS: "secret",
      SMTP_FROM: "",
    });

    await sendEmail({
      to: "user@example.com",
      subject: "Hi",
      text: "Hello",
    });

    expect(mockSendMail).toHaveBeenCalledWith(
      expect.objectContaining({ from: "bot@example.com" }),
    );
  });
});
