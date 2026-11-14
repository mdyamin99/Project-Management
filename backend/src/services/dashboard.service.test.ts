import { beforeEach, describe, expect, it } from "vitest";

import { getDashboardSummary } from "./dashboard.service.js";

import {
  createTestProject,
  createTestTask,
  createTestUser,
} from "../test/helpers.js";
import type { TestUser } from "../test/helpers.js";

describe("Dashboard Service (integration)", () => {
  let owner: TestUser;
  let member: TestUser;
  let outsider: TestUser;

  beforeEach(async () => {
    owner = await createTestUser({ name: "Dash Owner" });
    member = await createTestUser({ name: "Dash Member" });
    outsider = await createTestUser({ name: "Dash Outsider" });
  });

  it("should return an empty summary for a user with no projects", async () => {
    const summary = await getDashboardSummary(outsider.id);

    expect(summary).toEqual({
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
      activities: [],
    });
  });

  it("should aggregate projects, tasks and team members", async () => {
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

    const ownerSummary = await getDashboardSummary(owner.id);

    expect(ownerSummary.stats).toMatchObject({
      projects: 1,
      tasks: 2,
      completed: 1,
      teamMembers: 2,
    });

    expect(ownerSummary.progress).toEqual({
      percent: 50,
      completed: 1,
      total: 2,
    });

    const memberSummary = await getDashboardSummary(member.id);

    expect(memberSummary.stats.projects).toBe(1);
    expect(memberSummary.stats.tasks).toBe(2);
  });

  it("should build a recent activity feed with sensible titles", async () => {
    const project = await createTestProject(owner.id, {
      name: "Activity Project",
    });

    await createTestTask(String(project._id), {
      title: "Fresh task",
      status: "TODO",
    });

    await createTestTask(String(project._id), {
      title: "Shipped task",
      status: "DONE",
    });

    const summary = await getDashboardSummary(owner.id);

    const titles = summary.activities.map((activity) => activity.title);

    expect(titles).toContain("Project created");
    expect(titles).toContain("Task completed");

    const projectActivity = summary.activities.find(
      (activity) => activity.title === "Project created",
    );

    expect(projectActivity?.description).toContain("Activity Project");

    const timestamps = summary.activities.map(
      (activity) => +new Date(activity.at),
    );

    expect([...timestamps].sort((a, b) => b - a)).toEqual(timestamps);
  });

  it("should cap the activity feed at 6 entries", async () => {
    for (let index = 0; index < 7; index++) {
      await createTestProject(owner.id, { name: `Project ${index}` });
    }

    const summary = await getDashboardSummary(owner.id);

    expect(summary.stats.projects).toBe(7);
    expect(summary.activities.length).toBeLessThanOrEqual(6);
  });

  it("should compute 100% when every task is done", async () => {
    const project = await createTestProject(owner.id);

    await createTestTask(String(project._id), {
      title: "Only task",
      status: "DONE",
    });

    const summary = await getDashboardSummary(owner.id);

    expect(summary.progress).toEqual({
      percent: 100,
      completed: 1,
      total: 1,
    });
  });
});
