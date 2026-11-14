import pino from "pino";
import { describe, expect, it } from "vitest";

import { logger } from "./logger.js";

describe("logger util", () => {
  it("should create a pino logger", () => {
    expect(logger).toBeDefined();
    expect(typeof logger.info).toBe("function");
    expect(typeof logger.error).toBe("function");
  });

  it("should use the configured log level", () => {
    expect(logger.level).toBe(process.env.LOG_LEVEL || "info");
  });

  it("should tag logs with the service name", () => {
    const symbols = Object.getOwnPropertySymbols(logger);
    const chindingsSymbol = symbols.find((symbol) =>
      String(symbol).includes("chindings"),
    );

    const chindings = chindingsSymbol
      ? String((logger as unknown as Record<symbol, unknown>)[chindingsSymbol])
      : "";

    expect(chindings).toContain('"service":"project-management-api"');
  });

  it("should redact sensitive fields like authorization and password", () => {
    const stringifiers = (logger as unknown as Record<symbol, unknown>)[
      pino.symbols.stringifiersSym
    ] as Record<string, unknown> | undefined;

    expect(stringifiers).toBeDefined();

    const keys = Object.keys(stringifiers ?? {});

    expect(keys).toContain("password");
    expect(keys).toContain("refreshToken");
    expect(keys).toContain("forgotPasswordToken");
    expect(keys).toContain("emailVerificationToken");

    expect(keys).toContain("req");
  });
});
