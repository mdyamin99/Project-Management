import { describe, expect, it } from "vitest";
import { AppError } from "./app-error.js";

describe("AppError", () => {
  it("creates an error with status code and error code", () => {
    const error = new AppError("Something went wrong", 400, "TEST_ERROR");

    expect(error.message).toBe("Something went wrong");
    expect(error.statusCode).toBe(400);
    expect(error.code).toBe("TEST_ERROR");
  });
});
