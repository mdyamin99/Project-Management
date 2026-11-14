import { AppError } from "../utils/app-error.js";
import {
  createUser,
  findUserByEmail,
  findUserByGithubId,
  findUserByGoogleId,
  findUserByLinkedinId,
  findUserByUsername,
  updateUserById,
} from "../repositories/user.repository.js";

function slug(value: string) {
  return String(value || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "")
    .slice(0, 18);
}

async function uniqueUsername(seed: string) {
  const base = slug(seed) || "user";
  let candidate = base;

  for (let i = 0; i < 60; i++) {
    const exists = await findUserByUsername(candidate);
    if (!exists) return candidate;

    const suffix = String(Math.floor(100 + Math.random() * 900)); // 3 digits
    candidate = `${base}${suffix}`.slice(0, 30);
  }

  throw new AppError(
    "Failed to generate username",
    500,
    "USERNAME_GENERATION_FAILED",
  );
}

type OAuthProvider = "google" | "github" | "linkedin";

export async function findOrCreateOAuthUser(input: {
  provider: OAuthProvider;
  providerId: string;
  email?: string | null;
  name?: string | null;
}) {
  const { provider, providerId } = input;

  const email = input.email?.toLowerCase().trim() || null;
  const name = input.name?.trim() || "User";

  const existingByProvider =
    provider === "google"
      ? await findUserByGoogleId(providerId)
      : provider === "github"
        ? await findUserByGithubId(providerId)
        : await findUserByLinkedinId(providerId);

  if (existingByProvider) return existingByProvider;

  if (email) {
    const existingByEmail = await findUserByEmail(email);

    if (existingByEmail) {
      const patch =
        provider === "google"
          ? { googleId: providerId, isEmailVerified: true }
          : provider === "github"
            ? { githubId: providerId, isEmailVerified: true }
            : { linkedinId: providerId, isEmailVerified: true };

      const updated = await updateUserById(
        existingByEmail._id.toString(),
        patch,
      );

      if (!updated) {
        throw new AppError("User not found", 404, "USER_NOT_FOUND");
      }

      return updated;
    }
  }

  const username = await uniqueUsername(email || name);

  const finalEmail = email || `${provider}-${providerId}@oauth.local`;

  const payload: any = {
    name,
    username,
    email: finalEmail,
    isEmailVerified: true, // ✅ direct login, no verification
  };

  if (provider === "google") payload.googleId = providerId;
  if (provider === "github") payload.githubId = providerId;
  if (provider === "linkedin") payload.linkedinId = providerId;

  return createUser(payload);
}
