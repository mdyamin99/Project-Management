import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockResolveMx } = vi.hoisted(() => ({
  mockResolveMx: vi.fn(),
}));

vi.mock("dns/promises", () => ({
  default: {
    resolveMx: mockResolveMx,
  },
}));

import { assertUsableEmail } from "./validate-email.js";
import { AppError } from "./app-error.js";

describe("validate-email util", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should reject an email with invalid syntax", async () => {
    await expect(assertUsableEmail("not-an-email")).rejects.toMatchObject({
      statusCode: 400,
      code: "INVALID_EMAIL",
    });

    expect(mockResolveMx).not.toHaveBeenCalled();
  });

  it("should reject an email without a proper domain", async () => {
    await expect(assertUsableEmail("user@localhost")).rejects.toMatchObject({
      statusCode: 400,
      code: "INVALID_EMAIL",
    });
  });

  it("should warn about a typo like gmial.com", async () => {
    await expect(assertUsableEmail("someone@gmial.com")).rejects.toMatchObject({
      statusCode: 400,
      code: "EMAIL_DOMAIN_TYPO",
      message: expect.stringContaining("gmail.com"),
    });

    expect(mockResolveMx).not.toHaveBeenCalled();
  });

  it("should warn about a typo like hotmial.com", async () => {
    await expect(
      assertUsableEmail("someone@hotmial.com"),
    ).rejects.toMatchObject({
      code: "EMAIL_DOMAIN_TYPO",
      message: expect.stringContaining("hotmail.com"),
    });
  });

  it("should block disposable email providers", async () => {
    await expect(
      assertUsableEmail("throwaway@mailinator.com"),
    ).rejects.toMatchObject({
      statusCode: 400,
      code: "DISPOSABLE_EMAIL",
    });

    expect(mockResolveMx).not.toHaveBeenCalled();
  });

  it("should reject a domain without any MX records", async () => {
    mockResolveMx.mockRejectedValue(Object.assign(new Error("no mx"), {
      code: "ENODATA",
    }));

    await expect(
      assertUsableEmail("user@nonexistent-domain-xyz999.com"),
    ).rejects.toMatchObject({
      statusCode: 400,
      code: "EMAIL_DOMAIN_INVALID",
    });
  });

  it("should reject a domain that does not exist", async () => {
    mockResolveMx.mockRejectedValue(
      Object.assign(new Error("not found"), { code: "ENOTFOUND" }),
    );

    await expect(
      assertUsableEmail("user@thisdomaindoesnotexist999.com"),
    ).rejects.toMatchObject({
      code: "EMAIL_DOMAIN_INVALID",
    });
  });

  it("should reject when MX lookup returns an empty list", async () => {
    mockResolveMx.mockResolvedValue([]);

    await expect(assertUsableEmail("user@emptymx.com")).rejects.toMatchObject({
      code: "EMAIL_DOMAIN_INVALID",
    });
  });

  it("should accept a valid domain with MX records", async () => {
    mockResolveMx.mockResolvedValue([
      { exchange: "mail.example.com", priority: 10 },
    ]);

    await expect(
      assertUsableEmail("someone@gmail.com"),
    ).resolves.toBeUndefined();
  });

  it("should not block the user when the DNS lookup times out", async () => {
    mockResolveMx.mockRejectedValue(
      Object.assign(new Error("timeout"), { code: "MX_TIMEOUT" }),
    );

    await expect(
      assertUsableEmail("slow@slowdomain.com"),
    ).resolves.toBeUndefined();
  });

  it("should not block the user on unexpected DNS errors", async () => {
    mockResolveMx.mockRejectedValue(new Error("network down"));

    await expect(
      assertUsableEmail("ok@weirddomain.com"),
    ).resolves.toBeUndefined();
  });

  it("should throw AppError instances (so error middleware maps them)", async () => {
    mockResolveMx.mockResolvedValue([]);

    await expect(assertUsableEmail("user@emptymx.com")).rejects.toBeInstanceOf(
      AppError,
    );
  });
});
