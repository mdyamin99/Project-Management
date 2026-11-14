import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  mockCreateNotification,
  mockFindNotificationsByUser,
  mockCountUnreadByUser,
  mockMarkNotificationAsRead,
  mockMarkAllNotificationsAsRead,
  mockFindUserById,
  mockUpdateUserById,
  mockSendEmail,
} = vi.hoisted(() => ({
  mockCreateNotification: vi.fn(),
  mockFindNotificationsByUser: vi.fn(),
  mockCountUnreadByUser: vi.fn(),
  mockMarkNotificationAsRead: vi.fn(),
  mockMarkAllNotificationsAsRead: vi.fn(),
  mockFindUserById: vi.fn(),
  mockUpdateUserById: vi.fn(),
  mockSendEmail: vi.fn(),
}));

vi.mock("../repositories/notification.repository.js", () => ({
  createNotification: mockCreateNotification,
  findNotificationsByUser: mockFindNotificationsByUser,
  countUnreadByUser: mockCountUnreadByUser,
  markNotificationAsRead: mockMarkNotificationAsRead,
  markAllNotificationsAsRead: mockMarkAllNotificationsAsRead,
}));

vi.mock("../repositories/user.repository.js", () => ({
  findUserById: mockFindUserById,
  updateUserById: mockUpdateUserById,
}));

vi.mock("../utils/email.js", () => ({
  sendEmail: mockSendEmail,
}));

import {
  notifyProjectOwner,
  getMyNotifications,
  markAsRead,
  markAllAsRead,
  updateMyPreferences,
} from "./notification.service.js";

const OWNER_ID = "653a1f9c8b1c2d000000000a";
const MEMBER_ID = "653a1f9c8b1c2d000000000b";
const NOTIFICATION_ID = "653a1f9c8b1c2d0000000003";

const notifyInput = {
  ownerUserId: OWNER_ID,
  actorId: MEMBER_ID,
  projectId: "653a1f9c8b1c2d0000000001",
  type: "TASK_CREATED" as const,
  title: "New task assigned",
  message: (actorName: string) => `${actorName} assigned you a new task`,
};

const owner = (preferences?: {
  pushNotifications?: boolean;
  emailUpdates?: boolean;
}) => ({
  _id: OWNER_ID,
  email: "owner@example.com",
  name: "Owner User",
  ...(preferences ? { preferences } : {}),
});

describe("Notification Service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, "log").mockImplementation(() => {});
    mockSendEmail.mockResolvedValue(undefined);
    mockCreateNotification.mockResolvedValue({});
    mockFindUserById.mockImplementation(async (id: string) =>
      id === OWNER_ID ? owner() : { _id: MEMBER_ID, name: "Actor User" },
    );
  });

  describe("notifyProjectOwner", () => {
    it("should store a push notification when preferences are default", async () => {
      await notifyProjectOwner(notifyInput);

      expect(mockCreateNotification).toHaveBeenCalledWith({
        user: OWNER_ID,
        project: notifyInput.projectId,
        type: "TASK_CREATED",
        title: "New task assigned",
        message: "Actor User assigned you a new task",
      });

      expect(mockSendEmail).toHaveBeenCalledWith({
        to: "owner@example.com",
        subject: "[ProjectFlow] New task assigned",
        text: "Actor User assigned you a new task",
      });
    });

    it("should send nothing when the owner acts on their own project", async () => {
      await notifyProjectOwner({ ...notifyInput, actorId: OWNER_ID });

      expect(mockFindUserById).not.toHaveBeenCalled();
      expect(mockCreateNotification).not.toHaveBeenCalled();
      expect(mockSendEmail).not.toHaveBeenCalled();
    });

    it("should skip silently when the owner no longer exists", async () => {
      mockFindUserById.mockResolvedValue(null);

      await notifyProjectOwner(notifyInput);

      expect(mockCreateNotification).not.toHaveBeenCalled();
      expect(mockSendEmail).not.toHaveBeenCalled();
    });

    it("should not store a push notification when push is off", async () => {
      mockFindUserById.mockImplementation(async (id: string) =>
        id === OWNER_ID
          ? owner({ pushNotifications: false, emailUpdates: true })
          : { _id: MEMBER_ID, name: "Actor User" },
      );

      await notifyProjectOwner(notifyInput);

      expect(mockCreateNotification).not.toHaveBeenCalled();
      expect(mockSendEmail).toHaveBeenCalledTimes(1);
    });

    it("should send nothing when both preferences are off", async () => {
      mockFindUserById.mockImplementation(async (id: string) =>
        id === OWNER_ID
          ? owner({ pushNotifications: false, emailUpdates: false })
          : { _id: MEMBER_ID, name: "Actor User" },
      );

      await notifyProjectOwner(notifyInput);

      expect(mockCreateNotification).not.toHaveBeenCalled();
      expect(mockSendEmail).not.toHaveBeenCalled();
    });

    it("should fall back to 'Someone' when the actor cannot be loaded", async () => {
      mockFindUserById.mockImplementation(async (id: string) =>
        id === OWNER_ID ? owner() : null,
      );

      await notifyProjectOwner(notifyInput);

      expect(mockCreateNotification).toHaveBeenCalledWith(
        expect.objectContaining({
          message: "Someone assigned you a new task",
        }),
      );
    });

    it("should never fail the main action when email fails", async () => {
      mockSendEmail.mockRejectedValue(new Error("SMTP down"));

      await expect(notifyProjectOwner(notifyInput)).resolves.toBeUndefined();

      expect(mockCreateNotification).toHaveBeenCalledTimes(1);
    });

    it("should never fail the main action when storing fails", async () => {
      mockCreateNotification.mockRejectedValue(new Error("DB down"));

      await expect(notifyProjectOwner(notifyInput)).resolves.toBeUndefined();
    });
  });

  describe("getMyNotifications", () => {
    it("should return the user's notifications and unread count", async () => {
      const notifications = [{ _id: NOTIFICATION_ID, read: false }];
      mockFindNotificationsByUser.mockResolvedValue(notifications);
      mockCountUnreadByUser.mockResolvedValue(1);

      const result = await getMyNotifications(OWNER_ID);

      expect(result).toEqual({ notifications, unreadCount: 1 });
      expect(mockFindNotificationsByUser).toHaveBeenCalledWith(OWNER_ID);
      expect(mockCountUnreadByUser).toHaveBeenCalledWith(OWNER_ID);
    });
  });

  describe("markAsRead", () => {
    it("should reject an invalid notification id", async () => {
      await expect(markAsRead(OWNER_ID, "bad-id")).rejects.toMatchObject({
        statusCode: 400,
        code: "INVALID_ID",
      });

      expect(mockMarkNotificationAsRead).not.toHaveBeenCalled();
    });

    it("should reject when the notification is not found", async () => {
      mockMarkNotificationAsRead.mockResolvedValue(null);

      await expect(
        markAsRead(OWNER_ID, NOTIFICATION_ID),
      ).rejects.toMatchObject({
        statusCode: 404,
        code: "NOTIFICATION_NOT_FOUND",
      });
    });

    it("should return the marked notification", async () => {
      const notification = { _id: NOTIFICATION_ID, read: true };
      mockMarkNotificationAsRead.mockResolvedValue(notification);

      const result = await markAsRead(OWNER_ID, NOTIFICATION_ID);

      expect(result).toBe(notification);
      expect(mockMarkNotificationAsRead).toHaveBeenCalledWith(
        OWNER_ID,
        NOTIFICATION_ID,
      );
    });
  });

  describe("markAllAsRead", () => {
    it("should return how many were updated", async () => {
      mockMarkAllNotificationsAsRead.mockResolvedValue({ modifiedCount: 3 });

      const result = await markAllAsRead(OWNER_ID);

      expect(result).toEqual({ updated: 3 });
    });

    it("should default to 0 when nothing is returned", async () => {
      mockMarkAllNotificationsAsRead.mockResolvedValue({});

      const result = await markAllAsRead(OWNER_ID);

      expect(result).toEqual({ updated: 0 });
    });
  });

  describe("updateMyPreferences", () => {
    it("should reject a payload without any boolean", async () => {
      await expect(
        updateMyPreferences(OWNER_ID, {
          pushNotifications: "yes" as unknown as boolean,
        }),
      ).rejects.toMatchObject({
        statusCode: 400,
        code: "INVALID_PREFERENCE",
      });

      expect(mockUpdateUserById).not.toHaveBeenCalled();
    });

    it("should reject an unknown user", async () => {
      mockFindUserById.mockResolvedValue(null);

      await expect(
        updateMyPreferences(OWNER_ID, { pushNotifications: false }),
      ).rejects.toMatchObject({
        statusCode: 404,
        code: "USER_NOT_FOUND",
      });
    });

    it("should merge a partial update with current preferences", async () => {
      mockFindUserById.mockResolvedValue(
        owner({ pushNotifications: true, emailUpdates: true }),
      );

      mockUpdateUserById.mockResolvedValue({
        preferences: {
          pushNotifications: false,
          emailUpdates: true,
        },
      });

      const result = await updateMyPreferences(OWNER_ID, {
        pushNotifications: false,
      });

      expect(mockUpdateUserById).toHaveBeenCalledWith(OWNER_ID, {
        preferences: {
          pushNotifications: false,
          emailUpdates: true,
        },
      });

      expect(result.preferences.pushNotifications).toBe(false);
      expect(result.preferences.emailUpdates).toBe(true);
    });

    it("should keep defaults when the user has no stored preferences", async () => {
      mockFindUserById.mockResolvedValue({ _id: OWNER_ID });
      mockUpdateUserById.mockResolvedValue(null);

      const result = await updateMyPreferences(OWNER_ID, {
        emailUpdates: false,
      });

      expect(result.preferences).toEqual({
        pushNotifications: true,
        emailUpdates: false,
      });
    });
  });
});
