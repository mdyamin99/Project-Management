import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../utils/email.js", () => ({
  sendEmail: vi.fn(),
}));

import app from "../app.js";
import { Notification } from "../models/notification.model.js";

import {
  createTestProject,
  createTestTask,
  createTestUser,
} from "../test/helpers.js";
import type { TestUser } from "../test/helpers.js";

describe("Comment API", () => {
  let owner: TestUser;
  let member: TestUser;
  let outsider: TestUser;

  let projectId: string;
  let taskId: string;

  const commentsUrl = () =>
    `/api/projects/${projectId}/tasks/${taskId}/comments`;

  beforeEach(async () => {
    owner = await createTestUser({ name: "Comment Owner" });
    member = await createTestUser({ name: "Comment Member" });
    outsider = await createTestUser({ name: "Comment Outsider" });

    const project = await createTestProject(owner.id, {
      members: [member.id],
    });

    projectId = String(project._id);

    const task = await createTestTask(projectId, {
      title: "Comment target task",
    });

    taskId = String(task._id);
  });

  it("should let a member create a comment and notify the owner", async () => {
    const response = await request(app)
      .post(commentsUrl())
      .set("Authorization", `Bearer ${member.token}`)
      .send({ content: "Looks good to me" });

    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);

    expect(response.body.data).toMatchObject({
      content: "Looks good to me",
    });

    expect(response.body.data.author.name).toBe("Comment Member");

    const notifications = await Notification.find({ user: owner.id });

    expect(notifications).toHaveLength(1);
    expect(notifications[0].type).toBe("COMMENT_CREATED");
    expect(notifications[0].message).toContain("Comment Member");
  });

  it("should list the comments of a task", async () => {
    await request(app)
      .post(commentsUrl())
      .set("Authorization", `Bearer ${member.token}`)
      .send({ content: "First comment" });

    await request(app)
      .post(commentsUrl())
      .set("Authorization", `Bearer ${owner.token}`)
      .send({ content: "Second comment" });

    const response = await request(app)
      .get(commentsUrl())
      .set("Authorization", `Bearer ${member.token}`);

    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(2);
    expect(response.body.data[0].content).toBe("First comment");
  });

  it("should reject an empty comment", async () => {
    const response = await request(app)
      .post(commentsUrl())
      .set("Authorization", `Bearer ${member.token}`)
      .send({ content: "" });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("should reject a user who is not a project member", async () => {
    const response = await request(app)
      .post(commentsUrl())
      .set("Authorization", `Bearer ${outsider.token}`)
      .send({ content: "Let me in" });

    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe("FORBIDDEN");
  });

  it("should let the author delete their own comment", async () => {
    const createResponse = await request(app)
      .post(commentsUrl())
      .set("Authorization", `Bearer ${member.token}`)
      .send({ content: "Delete me" });

    const commentId = createResponse.body.data._id;

    const deleteResponse = await request(app)
      .delete(`${commentsUrl()}/${commentId}`)
      .set("Authorization", `Bearer ${member.token}`);

    expect(deleteResponse.status).toBe(200);

    const listResponse = await request(app)
      .get(commentsUrl())
      .set("Authorization", `Bearer ${member.token}`);

    expect(listResponse.body.data).toHaveLength(0);
  });

  it("should not let someone else delete a comment", async () => {
    const createResponse = await request(app)
      .post(commentsUrl())
      .set("Authorization", `Bearer ${member.token}`)
      .send({ content: "Not yours" });

    const commentId = createResponse.body.data._id;

    const deleteResponse = await request(app)
      .delete(`${commentsUrl()}/${commentId}`)
      .set("Authorization", `Bearer ${owner.token}`);

    expect(deleteResponse.status).toBe(403);
    expect(deleteResponse.body.error.code).toBe("FORBIDDEN");
  });

  it("should reject deleting a comment with an invalid id", async () => {
    const response = await request(app)
      .delete(`${commentsUrl()}/not-an-object-id`)
      .set("Authorization", `Bearer ${member.token}`);

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("INVALID_ID");
  });

  it("should require authentication", async () => {
    const response = await request(app).get(commentsUrl());

    expect(response.status).toBe(401);
    expect(response.body.success).toBe(false);
  });
});
