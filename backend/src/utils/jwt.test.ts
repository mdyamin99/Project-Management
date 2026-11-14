import jwt from "jsonwebtoken";
import { describe, expect, it } from "vitest";

import { generateAccessToken } from "./jwt.js";

const JWT_SECRET = process.env.JWT_SECRET;

describe("jwt util", () => {
  it("should generate a signed access token", () => {
    const token = generateAccessToken("user-123");

    expect(typeof token).toBe("string");
    expect(token.split(".")).toHaveLength(3);
  });

  it("should embed the user id as the sub claim", () => {
    const token = generateAccessToken("user-123");

    const payload = jwt.verify(token, JWT_SECRET as string) as jwt.JwtPayload;

    expect(payload.sub).toBe("user-123");
  });

  it("should produce a different token for a different user", () => {
    expect(generateAccessToken("user-a")).not.toBe(
      generateAccessToken("user-b"),
    );
  });

  it("should not verify a token signed with a wrong secret", () => {
    const token = jwt.sign({ sub: "user-123" }, "wrong-secret");

    expect(() => jwt.verify(token, JWT_SECRET as string)).toThrow();
  });
});
