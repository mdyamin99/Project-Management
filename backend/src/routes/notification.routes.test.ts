import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";

import app from "../app.js";
import { Notification } from "../models/notification.model.js";

import { createTestUser } from "../test/helpers.js";
import type { TestUser } from "../test/helpers.js";

describe("Notification API", () => {
  let user: TestUser;
  let other: TestUser;

  const createNotificationFor = async (userId: string, title: string) => {
    return Notification.create({
      user: userId,
      type: "TASK_CREATED",
      title,
      message: `"${title}" was created`,
    });
  };

  beforeEach(async () => {
    user = await createTestUser({ name: "Notify User" });
    other = await createTestUser({ name: "Notify Other" });
  });

  it("should list the user's notifications with an unread count", async () => {
    await createNotificationFor(user.id, "First");
    await createNotificationFor(user.id, "Second");

    const response = await request(app)
      .get("/api/notifications")
      .set("Authorization", `Bearer ${user.token}`);

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);

    expect(response.body.data.notifications).toHaveLength(2);
    expect(response.body.data.unreadCount).toBe(2);
  });

  it("should not show another user's notifications", async () => {
    await createNotificationFor(other.id, "Not yours");

    const response = await request(app)
      .get("/api/notifications")
      .set("Authorization", `Bearer ${user.token}`);

    expect(response.status).toBe(200);
    expect(response.body.data.notifications).toHaveLength(0);
    expect(response.body.data.unreadCount).toBe(0);
  });

  it("should mark a single notification as read", async () => {
    const notification = await createNotificationFor(user.id, "Read me");

    const response = await request(app)
      .patch(`/api/notifications/${notification._id}/read`)
      .set("Authorization", `Bearer ${user.token}`);

    expect(response.status).toBe(200);
    expect(response.body.data.read).toBe(true);

    const listResponse = await request(app)
      .get("/api/notifications")
      .set("Authorization", `Bearer ${user.token}`);

    expect(listResponse.body.data.unreadCount).toBe(0);
  });

  it("should not let a user mark someone else's notification as read", async () => {
    const notification = await createNotificationFor(other.id, "Not yours");

    const response = await request(app)
      .patch(`/api/notifications/${notification._id}/read`)
      .set("Authorization", `Bearer ${user.token}`);

    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe("NOTIFICATION_NOT_FOUND");
  });

  it("should reject an invalid notification id", async () => {
    const response = await request(app)
      .patch("/api/notifications/not-an-id/read")
      .set("Authorization", `Bearer ${user.token}`);

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("INVALID_ID");
  });

  it("should mark all notifications as read", async () => {
    await createNotificationFor(user.id, "One");
    await createNotificationFor(user.id, "Two");
    await createNotificationFor(user.id, "Three");

    const response = await request(app)
      .patch("/api/notifications/read-all")
      .set("Authorization", `Bearer ${user.token}`);

    expect(response.status).toBe(200);
    expect(response.body.data.updated).toBe(3);

    const listResponse = await request(app)
      .get("/api/notifications")
      .set("Authorization", `Bearer ${user.token}`);

    expect(listResponse.body.data.unreadCount).toBe(0);
  });

  it("should update notification preferences", async () => {
    const response = await request(app)
      .patch("/api/notifications/preferences")
      .set("Authorization", `Bearer ${user.token}`)
      .send({ pushNotifications: false });

    expect(response.status).toBe(200);
    expect(response.body.data.preferences.pushNotifications).toBe(false);
    expect(response.body.data.preferences.emailUpdates).toBe(true);
  });

  it("should reject an invalid preference payload", async () => {
    const response = await request(app)
      .patch("/api/notifications/preferences")
      .set("Authorization", `Bearer ${user.token}`)
      .send({ pushNotifications: "yes" });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("INVALID_PREFERENCE");
  });

  it("should require authentication", async () => {
    const response = await request(app).get("/api/notifications");

    expect(response.status).toBe(401);
    expect(response.body.success).toBe(false);
  });
});
