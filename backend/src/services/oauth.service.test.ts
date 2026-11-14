import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  mockCreateUser,
  mockFindUserByEmail,
  mockFindUserByGithubId,
  mockFindUserByGoogleId,
  mockFindUserByLinkedinId,
  mockFindUserByUsername,
  mockUpdateUserById,
} = vi.hoisted(() => ({
  mockCreateUser: vi.fn(),
  mockFindUserByEmail: vi.fn(),
  mockFindUserByGithubId: vi.fn(),
  mockFindUserByGoogleId: vi.fn(),
  mockFindUserByLinkedinId: vi.fn(),
  mockFindUserByUsername: vi.fn(),
  mockUpdateUserById: vi.fn(),
}));

vi.mock("../repositories/user.repository.js", () => ({
  createUser: mockCreateUser,
  findUserByEmail: mockFindUserByEmail,
  findUserByGithubId: mockFindUserByGithubId,
  findUserByGoogleId: mockFindUserByGoogleId,
  findUserByLinkedinId: mockFindUserByLinkedinId,
  findUserByUsername: mockFindUserByUsername,
  updateUserById: mockUpdateUserById,
}));

import { findOrCreateOAuthUser } from "./oauth.service.js";

describe("OAuth Service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockFindUserByUsername.mockResolvedValue(null);
    mockFindUserByEmail.mockResolvedValue(null);
    mockFindUserByGoogleId.mockResolvedValue(null);
    mockFindUserByGithubId.mockResolvedValue(null);
    mockFindUserByLinkedinId.mockResolvedValue(null);
  });

  describe("existing accounts", () => {
    it("should return the user already linked to Google", async () => {
      const existing = { _id: "user-1", email: "user@example.com" };
      mockFindUserByGoogleId.mockResolvedValue(existing);

      const result = await findOrCreateOAuthUser({
        provider: "google",
        providerId: "google-123",
        email: "user@example.com",
        name: "User",
      });

      expect(result).toBe(existing);
      expect(mockFindUserByEmail).not.toHaveBeenCalled();
      expect(mockCreateUser).not.toHaveBeenCalled();
    });

    it("should use the GitHub lookup for the github provider", async () => {
      const existing = { _id: "user-1" };
      mockFindUserByGithubId.mockResolvedValue(existing);

      const result = await findOrCreateOAuthUser({
        provider: "github",
        providerId: "gh-123",
      });

      expect(result).toBe(existing);
      expect(mockFindUserByGithubId).toHaveBeenCalledWith("gh-123");
      expect(mockFindUserByGoogleId).not.toHaveBeenCalled();
    });

    it("should use the LinkedIn lookup for the linkedin provider", async () => {
      const existing = { _id: "user-1" };
      mockFindUserByLinkedinId.mockResolvedValue(existing);

      const result = await findOrCreateOAuthUser({
        provider: "linkedin",
        providerId: "li-123",
      });

      expect(result).toBe(existing);
      expect(mockFindUserByLinkedinId).toHaveBeenCalledWith("li-123");
    });
  });

  describe("linking by email", () => {
    it("should link the provider id to an existing email account", async () => {
      mockFindUserByEmail.mockResolvedValue({
        _id: { toString: () => "user-1" },
        email: "user@example.com",
      });

      const updated = { _id: "user-1", googleId: "google-123" };
      mockUpdateUserById.mockResolvedValue(updated);

      const result = await findOrCreateOAuthUser({
        provider: "google",
        providerId: "google-123",
        email: "USER@Example.com ",
        name: "User",
      });

      expect(mockFindUserByEmail).toHaveBeenCalledWith("user@example.com");

      expect(mockUpdateUserById).toHaveBeenCalledWith("user-1", {
        googleId: "google-123",
        isEmailVerified: true,
      });

      expect(result).toBe(updated);
      expect(mockCreateUser).not.toHaveBeenCalled();
    });

    it("should link githubId for the github provider", async () => {
      mockFindUserByEmail.mockResolvedValue({
        _id: { toString: () => "user-1" },
      });

      mockUpdateUserById.mockResolvedValue({ _id: "user-1" });

      await findOrCreateOAuthUser({
        provider: "github",
        providerId: "gh-123",
        email: "user@example.com",
      });

      expect(mockUpdateUserById).toHaveBeenCalledWith("user-1", {
        githubId: "gh-123",
        isEmailVerified: true,
      });
    });

    it("should throw 404 when the update fails", async () => {
      mockFindUserByEmail.mockResolvedValue({
        _id: { toString: () => "user-1" },
      });

      mockUpdateUserById.mockResolvedValue(null);

      await expect(
        findOrCreateOAuthUser({
          provider: "google",
          providerId: "google-123",
          email: "user@example.com",
        }),
      ).rejects.toMatchObject({
        statusCode: 404,
        code: "USER_NOT_FOUND",
      });
    });
  });

  describe("creating a new user", () => {
    it("should create a verified user with a username derived from the email", async () => {
      mockCreateUser.mockResolvedValue({ _id: "user-new" });

      const result = await findOrCreateOAuthUser({
        provider: "google",
        providerId: "google-123",
        email: "New.User+tag@Example.com",
        name: "New User",
      });

      expect(result).toEqual({ _id: "user-new" });

      expect(mockFindUserByUsername).toHaveBeenCalledWith(
        expect.stringMatching(/^newusertagexample/),
      );

      expect(mockCreateUser).toHaveBeenCalledWith({
        name: "New User",
        username: expect.stringMatching(/^newusertagexample/),
        email: "new.user+tag@example.com",
        isEmailVerified: true,
        googleId: "google-123",
      });
    });

    it("should fall back to a provider placeholder when no email is given", async () => {
      mockCreateUser.mockResolvedValue({ _id: "user-new" });

      await findOrCreateOAuthUser({
        provider: "github",
        providerId: "424242",
        name: "Octo Cat",
      });

      expect(mockCreateUser).toHaveBeenCalledWith(
        expect.objectContaining({
          username: "octocat",
          email: "github-424242@oauth.local",
          githubId: "424242",
          isEmailVerified: true,
        }),
      );
    });

    it("should default the display name to 'User'", async () => {
      mockCreateUser.mockResolvedValue({ _id: "user-new" });

      await findOrCreateOAuthUser({
        provider: "google",
        providerId: "google-123",
        email: "someone@example.com",
        name: null,
      });

      expect(mockCreateUser).toHaveBeenCalledWith(
        expect.objectContaining({ name: "User" }),
      );
    });

    it("should append a random suffix when the username is taken", async () => {
      mockFindUserByUsername
        .mockResolvedValueOnce({ _id: "taken" }) // base exists
        .mockResolvedValueOnce(null); // base + suffix is free

      mockCreateUser.mockResolvedValue({ _id: "user-new" });

      await findOrCreateOAuthUser({
        provider: "google",
        providerId: "google-123",
        email: "taken@example.com",
        name: "Taken",
      });

      const username = vi.mocked(mockCreateUser).mock.calls[0][0]
        .username as string;

      expect(username.startsWith("takenexamplecom")).toBe(true);
      expect(username).not.toBe("takenexamplecom");
    });

    it("should give up after exhausting username attempts", async () => {
      mockFindUserByUsername.mockResolvedValue({ _id: "always-taken" });

      await expect(
        findOrCreateOAuthUser({
          provider: "google",
          providerId: "google-123",
          email: "busy@example.com",
        }),
      ).rejects.toMatchObject({
        statusCode: 500,
        code: "USERNAME_GENERATION_FAILED",
      });

      expect(mockCreateUser).not.toHaveBeenCalled();
    });
  });
});
