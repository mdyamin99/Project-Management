import request from "supertest";
import { describe, expect, it, vi } from "vitest";

vi.mock("../utils/email.js", () => ({
  sendEmail: vi.fn(),
}));

import app from "../app.js";

describe("Project API", () => {
  it("should create a project for an authenticated user", async () => {
    await request(app).post("/api/auth/register").send({
      name: "Project Owner",
      username: "projectowner",
      email: "projectowner@example.com",
      password: "password123",
    });

    const loginResponse = await request(app).post("/api/auth/login").send({
      email: "projectowner@example.com",
      password: "password123",
    });

    expect(loginResponse.status).toBe(200);

    const accessToken = loginResponse.body.data.accessToken;
    const userId = loginResponse.body.data.user.id;

    const response = await request(app)
      .post("/api/projects/")
      .set("Authorization", `Bearer ${accessToken}`)
      .send({
        name: "Test Project",
        description: "Project integration test",
      });

    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);

    expect(response.body.data).toMatchObject({
      name: "Test Project",
      description: "Project integration test",
    });

    expect(response.body.data.owner).toBe(userId);
  });

  it("should return projects for an authenticated user", async () => {
    await request(app).post("/api/auth/register").send({
      name: "Project Owner",
      username: "listowner",
      email: "listowner@example.com",
      password: "password123",
    });

    const loginResponse = await request(app).post("/api/auth/login").send({
      email: "listowner@example.com",
      password: "password123",
    });

    const accessToken = loginResponse.body.data.accessToken;

    const createResponse = await request(app)
      .post("/api/projects/")
      .set("Authorization", `Bearer ${accessToken}`)
      .send({
        name: "List Test Project",
        description: "Testing project list",
      });

    expect(createResponse.status).toBe(201);

    const response = await request(app)
      .get("/api/projects/")
      .set("Authorization", `Bearer ${accessToken}`);

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.data).toHaveLength(1);

    expect(response.body.data[0]).toMatchObject({
      name: "List Test Project",
      description: "Testing project list",
    });
  });

  it("should allow the owner to update the project", async () => {
    await request(app).post("/api/auth/register").send({
      name: "Project Owner",
      username: "updateowner",
      email: "updateowner@example.com",
      password: "password123",
    });

    const loginResponse = await request(app).post("/api/auth/login").send({
      email: "updateowner@example.com",
      password: "password123",
    });

    const accessToken = loginResponse.body.data.accessToken;

    const createResponse = await request(app)
      .post("/api/projects/")
      .set("Authorization", `Bearer ${accessToken}`)
      .send({
        name: "Original Project",
        description: "Original description",
      });

    expect(createResponse.status).toBe(201);

    const projectId = createResponse.body.data._id;

    const response = await request(app)
      .patch(`/api/projects/${projectId}`)
      .set("Authorization", `Bearer ${accessToken}`)
      .send({
        name: "Updated Project",
        description: "Updated description",
      });

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);

    expect(response.body.data).toMatchObject({
      name: "Updated Project",
      description: "Updated description",
    });
  });

  it("should prevent a non-owner from updating the project", async () => {
    await request(app).post("/api/auth/register").send({
      name: "Project Owner",
      username: "realowner",
      email: "realowner@example.com",
      password: "password123",
    });

    const ownerLogin = await request(app).post("/api/auth/login").send({
      email: "realowner@example.com",
      password: "password123",
    });

    const ownerToken = ownerLogin.body.data.accessToken;

    const createResponse = await request(app)
      .post("/api/projects/")
      .set("Authorization", `Bearer ${ownerToken}`)
      .send({
        name: "Owner Project",
        description: "Owner description",
      });

    expect(createResponse.status).toBe(201);

    const projectId = createResponse.body.data._id;

    await request(app).post("/api/auth/register").send({
      name: "Another User",
      username: "anotheruser",
      email: "anotheruser@example.com",
      password: "password123",
    });

    const memberLogin = await request(app).post("/api/auth/login").send({
      email: "anotheruser@example.com",
      password: "password123",
    });

    const memberToken = memberLogin.body.data.accessToken;

    const response = await request(app)
      .patch(`/api/projects/${projectId}`)
      .set("Authorization", `Bearer ${memberToken}`)
      .send({
        name: "Unauthorized Update",
      });

    expect(response.status).toBe(403);
    expect(response.body.success).toBe(false);
    expect(response.body.error.code).toBe("FORBIDDEN");
  });

  it("should allow the project owner to delete a project", async () => {
    await request(app).post("/api/auth/register").send({
      name: "Delete Owner",
      username: "deleteowner",
      email: "deleteowner@example.com",
      password: "password123",
    });

    const loginResponse = await request(app).post("/api/auth/login").send({
      email: "deleteowner@example.com",
      password: "password123",
    });

    const accessToken = loginResponse.body.data.accessToken;

    const createResponse = await request(app)
      .post("/api/projects/")
      .set("Authorization", `Bearer ${accessToken}`)
      .send({
        name: "Project To Delete",
        description: "Delete test",
      });

    expect(createResponse.status).toBe(201);

    const projectId = createResponse.body.data._id;

    const response = await request(app)
      .delete(`/api/projects/${projectId}`)
      .set("Authorization", `Bearer ${accessToken}`);

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
  });

  it("should allow the project owner to add a member", async () => {
    await request(app).post("/api/auth/register").send({
      name: "Project Owner",
      username: "memberowner",
      email: "memberowner@example.com",
      password: "password123",
    });

    const ownerLogin = await request(app).post("/api/auth/login").send({
      email: "memberowner@example.com",
      password: "password123",
    });

    const ownerToken = ownerLogin.body.data.accessToken;

    const createProjectResponse = await request(app)
      .post("/api/projects/")
      .set("Authorization", `Bearer ${ownerToken}`)
      .send({
        name: "Member Test Project",
        description: "Testing project members",
      });

    expect(createProjectResponse.status).toBe(201);

    const projectId = createProjectResponse.body.data._id;

    const memberRegisterResponse = await request(app)
      .post("/api/auth/register")
      .send({
        name: "Project Member",
        username: "projectmember",
        email: "projectmember@example.com",
        password: "password123",
      });

    expect(memberRegisterResponse.status).toBe(201);

    const memberId = memberRegisterResponse.body.data.user.id;

    const response = await request(app)
      .post(`/api/projects/${projectId}/members`)
      .set("Authorization", `Bearer ${ownerToken}`)
      .send({
        userId: memberId,
      });

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);

    const memberIds = response.body.data.members.map(
      (member: { _id: string }) => member._id,
    );

    expect(memberIds).toContain(memberId);
  });

  it("should prevent a non-owner from adding a member", async () => {
    await request(app).post("/api/auth/register").send({
      name: "Project Owner",
      username: "addrealowner",
      email: "addrealowner@example.com",
      password: "password123",
    });

    const ownerLogin = await request(app).post("/api/auth/login").send({
      email: "addrealowner@example.com",
      password: "password123",
    });

    const ownerToken = ownerLogin.body.data.accessToken;

    const createResponse = await request(app)
      .post("/api/projects/")
      .set("Authorization", `Bearer ${ownerToken}`)
      .send({
        name: "Protected Project",
        description: "Protected member management",
      });

    expect(createResponse.status).toBe(201);

    const projectId = createResponse.body.data._id;

    await request(app).post("/api/auth/register").send({
      name: "Regular Member",
      username: "regularmember",
      email: "regularmember@example.com",
      password: "password123",
    });

    const memberLogin = await request(app).post("/api/auth/login").send({
      email: "regularmember@example.com",
      password: "password123",
    });

    const memberToken = memberLogin.body.data.accessToken;

    await request(app).post("/api/auth/register").send({
      name: "New Member",
      username: "newmember",
      email: "newmember@example.com",
      password: "password123",
    });

    const newMemberLogin = await request(app).post("/api/auth/login").send({
      email: "newmember@example.com",
      password: "password123",
    });

    const newMemberId = newMemberLogin.body.data.user.id;

    const response = await request(app)
      .post(`/api/projects/${projectId}/members`)
      .set("Authorization", `Bearer ${memberToken}`)
      .send({
        userId: newMemberId,
      });

    expect(response.status).toBe(403);
    expect(response.body.success).toBe(false);
    expect(response.body.error.code).toBe("FORBIDDEN");
  });

  it("should not allow the owner to add themselves as a member", async () => {
    await request(app).post("/api/auth/register").send({
      name: "Self Owner",
      username: "selfowner",
      email: "selfowner@example.com",
      password: "password123",
    });

    const loginResponse = await request(app).post("/api/auth/login").send({
      email: "selfowner@example.com",
      password: "password123",
    });

    const accessToken = loginResponse.body.data.accessToken;
    const ownerId = loginResponse.body.data.user.id;

    const createResponse = await request(app)
      .post("/api/projects/")
      .set("Authorization", `Bearer ${accessToken}`)
      .send({
        name: "Self Member Project",
        description: "Self member test",
      });

    expect(createResponse.status).toBe(201);

    const projectId = createResponse.body.data._id;

    const response = await request(app)
      .post(`/api/projects/${projectId}/members`)
      .set("Authorization", `Bearer ${accessToken}`)
      .send({
        userId: ownerId,
      });

    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe("USER_ALREADY_OWNER");
    expect(response.body.success).toBe(false);
  });

  it("should prevent adding the same member twice", async () => {
    await request(app).post("/api/auth/register").send({
      name: "Duplicate Owner",
      username: "duplicateowner",
      email: "duplicateowner@example.com",
      password: "password123",
    });

    const ownerLogin = await request(app).post("/api/auth/login").send({
      email: "duplicateowner@example.com",
      password: "password123",
    });

    const ownerToken = ownerLogin.body.data.accessToken;

    const createResponse = await request(app)
      .post("/api/projects/")
      .set("Authorization", `Bearer ${ownerToken}`)
      .send({
        name: "Duplicate Member Project",
        description: "Duplicate member test",
      });

    expect(createResponse.status).toBe(201);

    const projectId = createResponse.body.data._id;

    await request(app).post("/api/auth/register").send({
      name: "Duplicate Member",
      username: "duplicatemember",
      email: "duplicatemember@example.com",
      password: "password123",
    });

    const memberLogin = await request(app).post("/api/auth/login").send({
      email: "duplicatemember@example.com",
      password: "password123",
    });

    const memberId = memberLogin.body.data.user.id;

    const firstResponse = await request(app)
      .post(`/api/projects/${projectId}/members`)
      .set("Authorization", `Bearer ${ownerToken}`)
      .send({
        userId: memberId,
      });

    expect(firstResponse.status).toBe(200);

    const secondResponse = await request(app)
      .post(`/api/projects/${projectId}/members`)
      .set("Authorization", `Bearer ${ownerToken}`)
      .send({
        userId: memberId,
      });

    expect(secondResponse.status).toBe(409);
    expect(secondResponse.body.error.code).toBe("USER_ALREADY_MEMBER");
    expect(secondResponse.body.success).toBe(false);
  });

  it("should allow the project owner to remove a member", async () => {
    await request(app).post("/api/auth/register").send({
      name: "Remove Owner",
      username: "removeowner",
      email: "removeowner@example.com",
      password: "password123",
    });

    const ownerLogin = await request(app).post("/api/auth/login").send({
      email: "removeowner@example.com",
      password: "password123",
    });

    const ownerToken = ownerLogin.body.data.accessToken;

    const createResponse = await request(app)
      .post("/api/projects/")
      .set("Authorization", `Bearer ${ownerToken}`)
      .send({
        name: "Remove Member Project",
        description: "Remove member test",
      });

    expect(createResponse.status).toBe(201);

    const projectId = createResponse.body.data._id;

    await request(app).post("/api/auth/register").send({
      name: "Member To Remove",
      username: "removemember",
      email: "removemember@example.com",
      password: "password123",
    });

    const memberLogin = await request(app).post("/api/auth/login").send({
      email: "removemember@example.com",
      password: "password123",
    });

    const memberId = memberLogin.body.data.user.id;

    const addResponse = await request(app)
      .post(`/api/projects/${projectId}/members`)
      .set("Authorization", `Bearer ${ownerToken}`)
      .send({
        userId: memberId,
      });

    expect(addResponse.status).toBe(200);

    const removeResponse = await request(app)
      .delete(`/api/projects/${projectId}/members`)
      .set("Authorization", `Bearer ${ownerToken}`)
      .send({
        userId: memberId,
      });

    expect(removeResponse.status).toBe(200);
    expect(removeResponse.body.success).toBe(true);
    expect(removeResponse.body.data.members).not.toContain(memberId);
  });

  it("should prevent a non-owner from removing a member", async () => {
    await request(app).post("/api/auth/register").send({
      name: "Remove Protected Owner",
      username: "removeprotectedowner",
      email: "removeprotectedowner@example.com",
      password: "password123",
    });

    const ownerLogin = await request(app).post("/api/auth/login").send({
      email: "removeprotectedowner@example.com",
      password: "password123",
    });

    const ownerToken = ownerLogin.body.data.accessToken;

    const createResponse = await request(app)
      .post("/api/projects/")
      .set("Authorization", `Bearer ${ownerToken}`)
      .send({
        name: "Protected Remove Project",
        description: "Protected remove test",
      });

    expect(createResponse.status).toBe(201);

    const projectId = createResponse.body.data._id;

    await request(app).post("/api/auth/register").send({
      name: "Existing Member",
      username: "existingmember",
      email: "existingmember@example.com",
      password: "password123",
    });

    const existingMemberLogin = await request(app)
      .post("/api/auth/login")
      .send({
        email: "existingmember@example.com",
        password: "password123",
      });

    const existingMemberId = existingMemberLogin.body.data.user.id;

    await request(app)
      .post(`/api/projects/${projectId}/members`)
      .set("Authorization", `Bearer ${ownerToken}`)
      .send({
        userId: existingMemberId,
      });

    const response = await request(app)
      .delete(`/api/projects/${projectId}/members`)
      .set(
        "Authorization",
        `Bearer ${existingMemberLogin.body.data.accessToken}`,
      )
      .send({
        userId: existingMemberId,
      });

    expect(response.status).toBe(403);
    expect(response.body.success).toBe(false);
    expect(response.body.error.code).toBe("FORBIDDEN");
  });
});
