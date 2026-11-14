import request from "supertest";
import { describe, expect, it, vi } from "vitest";

import app from "../app.js";

import {
  createTestProject,
  createTestTask,
  createTestUser,
} from "../test/helpers.js";

describe("Dashboard API", () => {
  it("should return an empty summary for a new user", async () => {
    const user = await createTestUser();

    const response = await request(app)
      .get("/api/dashboard/summary")
      .set("Authorization", `Bearer ${user.token}`);

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);

    expect(response.body.data).toMatchObject({
      stats: {
        projects: 0,
        tasks: 0,
        completed: 0,
        teamMembers: 0,
      },
      progress: {
        percent: 0,
        completed: 0,
        total: 0,
      },
    });

    expect(response.body.data.activities).toEqual([]);
  });

  it("should aggregate projects, tasks, progress and activities", async () => {
    const owner = await createTestUser({ name: "Dash Owner" });
    const member = await createTestUser({ name: "Dash Member" });

    const project = await createTestProject(owner.id, {
      members: [member.id],
    });

    await createTestTask(String(project._id), {
      title: "Open task",
      status: "TODO",
    });

    await createTestTask(String(project._id), {
      title: "Done task",
      status: "DONE",
    });

    const response = await request(app)
      .get("/api/dashboard/summary")
      .set("Authorization", `Bearer ${member.token}`);

    expect(response.status).toBe(200);

    expect(response.body.data.stats).toMatchObject({
      projects: 1,
      tasks: 2,
      completed: 1,
      teamMembers: 2,
    });

    expect(response.body.data.progress).toMatchObject({
      percent: 50,
      completed: 1,
      total: 2,
    });

    expect(response.body.data.activities.length).toBeGreaterThanOrEqual(2);

    const titles = response.body.data.activities.map(
      (activity: { title: string }) => activity.title,
    );

    expect(titles).toContain("Project created");
  });

  it("should only count the user's own projects", async () => {
    const owner = await createTestUser();
    const outsider = await createTestUser({ name: "Dash Outsider" });

    await createTestProject(owner.id);

    const response = await request(app)
      .get("/api/dashboard/summary")
      .set("Authorization", `Bearer ${outsider.token}`);

    expect(response.status).toBe(200);
    expect(response.body.data.stats.projects).toBe(0);
  });

  it("should require authentication", async () => {
    const response = await request(app).get("/api/dashboard/summary");

    expect(response.status).toBe(401);
    expect(response.body.success).toBe(false);
  });
});
