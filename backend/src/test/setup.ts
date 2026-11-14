import "dotenv/config";
import { beforeAll, afterAll, afterEach } from "vitest";
import { connectDatabase, disconnectDatabase } from "../config/database.js";
import { User } from "../models/user.model.js";
import { Project } from "../models/project.model.js";
import { Task } from "../models/task.model.js";
import { Comment } from "../models/comment.model.js";

beforeAll(async () => {
  await connectDatabase(process.env.MONGODB_TEST_URI);
});

afterEach(async () => {
  await Promise.all([
    User.deleteMany({}),
    Project.deleteMany({}),
    Task.deleteMany({}),
    Comment.deleteMany({}),
  ]);
});

afterAll(async () => {
  await disconnectDatabase();
});
