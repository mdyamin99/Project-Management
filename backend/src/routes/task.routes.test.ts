import { beforeEach, describe, expect, it, vi } from "vitest";
import request from "supertest";

vi.mock("../utils/email.js", () => ({
  sendEmail: vi.fn(),
}));

import app from "../app.js";
import { createTestUser } from "../test/helpers.js";

type TestUser = {
  token: string;
  id: string;
};

type TestProject = {
  id: string;
  token: string;
};

const createUser = async (suffix: string): Promise<TestUser> => {
  const user = await createTestUser({ name: `Task User ${suffix}` });

  return {
    token: user.token,
    id: user.id,
  };
};

const createProject = async (token: string): Promise<string> => {
  const response = await request(app)
    .post("/api/projects")
    .set("Authorization", `Bearer ${token}`)
    .send({
      name: `Task Test Project ${Date.now()}`,
      description: "Project for task route tests",
    });

  expect(response.status).toBe(201);

  return response.body.data._id;
};

describe("Task Routes", () => {
  let owner: TestUser;
  let member: TestUser;
  let unauthorizedUser: TestUser;
  let project: TestProject;

  beforeEach(async () => {
    owner = await createUser("owner");
    member = await createUser("member");
    unauthorizedUser = await createUser("unauthorized");

    const projectId = await createProject(owner.token);

    project = {
      id: projectId,
      token: owner.token,
    };

    const addMemberResponse = await request(app)
      .post(`/api/projects/${project.id}/members`)
      .set("Authorization", `Bearer ${owner.token}`)
      .send({
        userId: member.id,
      });

    expect(addMemberResponse.status).toBe(200);
  });

  it("should create a task", async () => {
    const response = await request(app)
      .post(`/api/projects/${project.id}/tasks`)
      .set("Authorization", `Bearer ${project.token}`)
      .send({
        title: "Create task test",
        description: "Testing task creation",
        priority: "HIGH",
        status: "TODO",
      });

    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);
    expect(response.body.data.title).toBe("Create task test");
    expect(response.body.data.priority).toBe("HIGH");
    expect(response.body.data.status).toBe("TODO");
  });

  it("should list project tasks", async () => {
    await request(app)
      .post(`/api/projects/${project.id}/tasks`)
      .set("Authorization", `Bearer ${project.token}`)
      .send({
        title: "List task one",
      });

    await request(app)
      .post(`/api/projects/${project.id}/tasks`)
      .set("Authorization", `Bearer ${project.token}`)
      .send({
        title: "List task two",
      });

    const response = await request(app)
      .get(`/api/projects/${project.id}/tasks`)
      .set("Authorization", `Bearer ${project.token}`);

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.data).toHaveLength(2);
  });

  it("should get a single task", async () => {
    const createResponse = await request(app)
      .post(`/api/projects/${project.id}/tasks`)
      .set("Authorization", `Bearer ${project.token}`)
      .send({
        title: "Get single task",
      });

    expect(createResponse.status).toBe(201);

    const taskId = createResponse.body.data._id;

    const response = await request(app)
      .get(`/api/projects/${project.id}/tasks/${taskId}`)
      .set("Authorization", `Bearer ${project.token}`);

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.data._id).toBe(taskId);
    expect(response.body.data.title).toBe("Get single task");
  });

  it("should update a task", async () => {
    const createResponse = await request(app)
      .post(`/api/projects/${project.id}/tasks`)
      .set("Authorization", `Bearer ${project.token}`)
      .send({
        title: "Task before update",
      });

    expect(createResponse.status).toBe(201);

    const taskId = createResponse.body.data._id;

    const response = await request(app)
      .patch(`/api/projects/${project.id}/tasks/${taskId}`)
      .set("Authorization", `Bearer ${project.token}`)
      .send({
        title: "Task after update",
        status: "IN_PROGRESS",
        priority: "HIGH",
      });

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.data.title).toBe("Task after update");
    expect(response.body.data.status).toBe("IN_PROGRESS");
    expect(response.body.data.priority).toBe("HIGH");
  });

  it("should delete a task", async () => {
    const createResponse = await request(app)
      .post(`/api/projects/${project.id}/tasks`)
      .set("Authorization", `Bearer ${project.token}`)
      .send({
        title: "Task to delete",
      });

    expect(createResponse.status).toBe(201);

    const taskId = createResponse.body.data._id;

    const deleteResponse = await request(app)
      .delete(`/api/projects/${project.id}/tasks/${taskId}`)
      .set("Authorization", `Bearer ${project.token}`);

    expect(deleteResponse.status).toBe(200);
    expect(deleteResponse.body.success).toBe(true);

    const getResponse = await request(app)
      .get(`/api/projects/${project.id}/tasks/${taskId}`)
      .set("Authorization", `Bearer ${project.token}`);

    expect(getResponse.status).toBe(404);
  });

  it("should assign a task to a project member", async () => {
    const createResponse = await request(app)
      .post(`/api/projects/${project.id}/tasks`)
      .set("Authorization", `Bearer ${project.token}`)
      .send({
        title: "Assigned task",
        assignedUser: member.id,
      });

    expect(createResponse.status).toBe(201);
    expect(createResponse.body.success).toBe(true);
    expect(createResponse.body.data.assignedUser._id).toBe(member.id);
    expect(createResponse.body.data.assignedUser.name).toBe("Task User member");
  });

  it("should filter tasks by status", async () => {
    await request(app)
      .post(`/api/projects/${project.id}/tasks`)
      .set("Authorization", `Bearer ${project.token}`)
      .send({
        title: "Todo task",
        status: "TODO",
      });

    await request(app)
      .post(`/api/projects/${project.id}/tasks`)
      .set("Authorization", `Bearer ${project.token}`)
      .send({
        title: "Progress task",
        status: "IN_PROGRESS",
      });

    const response = await request(app)
      .get(`/api/projects/${project.id}/tasks?status=IN_PROGRESS`)
      .set("Authorization", `Bearer ${project.token}`);

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.data).toHaveLength(1);
    expect(response.body.data[0].status).toBe("IN_PROGRESS");
  });

  it("should filter tasks by priority", async () => {
    await request(app)
      .post(`/api/projects/${project.id}/tasks`)
      .set("Authorization", `Bearer ${project.token}`)
      .send({
        title: "Low priority task",
        priority: "LOW",
      });

    await request(app)
      .post(`/api/projects/${project.id}/tasks`)
      .set("Authorization", `Bearer ${project.token}`)
      .send({
        title: "High priority task",
        priority: "HIGH",
      });

    const response = await request(app)
      .get(`/api/projects/${project.id}/tasks?priority=HIGH`)
      .set("Authorization", `Bearer ${project.token}`);

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.data).toHaveLength(1);
    expect(response.body.data[0].priority).toBe("HIGH");
  });

  it("should search tasks by title", async () => {
    await request(app)
      .post(`/api/projects/${project.id}/tasks`)
      .set("Authorization", `Bearer ${project.token}`)
      .send({
        title: "Searchable unique task",
      });

    await request(app)
      .post(`/api/projects/${project.id}/tasks`)
      .set("Authorization", `Bearer ${project.token}`)
      .send({
        title: "Another unrelated task",
      });

    const response = await request(app)
      .get(`/api/projects/${project.id}/tasks?search=Searchable%20unique`)
      .set("Authorization", `Bearer ${project.token}`);

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.data).toHaveLength(1);
    expect(response.body.data[0].title).toBe("Searchable unique task");
  });

  it("should prevent unauthorized user from accessing project tasks", async () => {
    const response = await request(app)
      .get(`/api/projects/${project.id}/tasks`)
      .set("Authorization", `Bearer ${unauthorizedUser.token}`);

    expect(response.status).toBe(403);
    expect(response.body.success).toBe(false);
    expect(response.body.error.code).toBe("FORBIDDEN");
  });

  it("should reject invalid task data", async () => {
    const response = await request(app)
      .post(`/api/projects/${project.id}/tasks`)
      .set("Authorization", `Bearer ${project.token}`)
      .send({
        title: "A",
        status: "INVALID_STATUS",
        priority: "INVALID_PRIORITY",
      });

    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
  });
});
