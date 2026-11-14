import bcrypt from "bcryptjs";
import { randomUUID } from "crypto";

import { User } from "../models/user.model.js";
import { Project } from "../models/project.model.js";
import { Task } from "../models/task.model.js";
import { generateAccessToken } from "../utils/jwt.js";

export type TestUser = {
  id: string;
  token: string;
  name: string;
  username: string;
  email: string;
};

export const createTestUser = async (
  overrides: {
    name?: string;
    username?: string;
    email?: string;
    isEmailVerified?: boolean;
    preferences?: {
      pushNotifications?: boolean;
      emailUpdates?: boolean;
    };
  } = {},
): Promise<TestUser> => {
  const unique = randomUUID().replace(/-/g, "").slice(0, 10);

  const name = overrides.name ?? `Test User ${unique}`;
  const username = (overrides.username ?? `user${unique}`).toLowerCase();
  const email = (overrides.email ?? `user${unique}@example.com`).toLowerCase();

  const user = await User.create({
    name,
    username,
    email,
    password: await bcrypt.hash("Password123!", 4),
    isEmailVerified: overrides.isEmailVerified ?? true,
    ...(overrides.preferences ? { preferences: overrides.preferences } : {}),
  });

  return {
    id: String(user._id),
    token: generateAccessToken(String(user._id)),
    name,
    username,
    email,
  };
};

export const createTestProject = async (
  ownerId: string,
  overrides: { name?: string; members?: string[] } = {},
) => {
  return Project.create({
    name: overrides.name ?? `Project ${randomUUID().slice(0, 8)}`,
    owner: ownerId,
    members: overrides.members ?? [],
  });
};

export const createTestTask = async (
  projectId: string,
  overrides: {
    title?: string;
    status?: "TODO" | "IN_PROGRESS" | "DONE";
    priority?: "LOW" | "MEDIUM" | "HIGH";
    assignedUser?: string;
  } = {},
) => {
  return Task.create({
    title: overrides.title ?? `Task ${randomUUID().slice(0, 8)}`,
    project: projectId,
    status: overrides.status ?? "TODO",
    priority: overrides.priority ?? "MEDIUM",
    ...(overrides.assignedUser ? { assignedUser: overrides.assignedUser } : {}),
  });
};
