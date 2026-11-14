import pino from "pino";

export const logger = pino({
  level: process.env.LOG_LEVEL || "info",

  base: {
    service: "project-management-api",
  },

  redact: {
    paths: [
      "req.headers.authorization",
      "req.headers.cookie",
      "password",
      "refreshToken",
      "forgotPasswordToken",
      "emailVerificationToken",
    ],
    censor: "[REDACTED]",
  },

  timestamp: pino.stdTimeFunctions.isoTime,
});
