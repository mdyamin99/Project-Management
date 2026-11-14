import { Types } from "mongoose";

import {
  createNotification,
  findNotificationsByUser,
  countUnreadByUser,
  markNotificationAsRead,
  markAllNotificationsAsRead,
} from "../repositories/notification.repository.js";

import {
  findUserById,
  updateUserById,
} from "../repositories/user.repository.js";

import type { NotificationType } from "../models/notification.model.js";
import { AppError } from "../utils/app-error.js";
import { sendEmail } from "../utils/email.js";

type Preferences = {
  pushNotifications: boolean;
  emailUpdates: boolean;
};

const getPreferences = (user: any): Preferences => ({
  pushNotifications: user?.preferences?.pushNotifications !== false,
  emailUpdates: user?.preferences?.emailUpdates !== false,
});

type NotifyProjectOwnerInput = {
  ownerUserId: string;
  actorId: string;
  projectId?: string;
  type: NotificationType;
  title: string;
  message: (actorName: string) => string;
};

export const notifyProjectOwner = async (input: NotifyProjectOwnerInput) => {
  try {
    if (input.ownerUserId === input.actorId) {
      return;
    }

    const [owner, actor] = await Promise.all([
      findUserById(input.ownerUserId),
      findUserById(input.actorId),
    ]);

    if (!owner) {
      return;
    }

    const preferences = getPreferences(owner);

    if (!preferences.pushNotifications && !preferences.emailUpdates) {
      return;
    }

    const actorName = actor?.name ?? "Someone";
    const message = input.message(actorName);

    if (preferences.pushNotifications) {
      await createNotification({
        user: String(owner._id),
        project: input.projectId,
        type: input.type,
        title: input.title,
        message,
      });
    }

    if (preferences.emailUpdates) {
      await sendEmail({
        to: owner.email,
        subject: `[ProjectFlow] ${input.title}`,
        text: message,
      }).catch(() => {
      });
    }
  } catch (error) {
    console.log("Notification failed:", error);
  }
};

export const getMyNotifications = async (userId: string) => {
  const [notifications, unreadCount] = await Promise.all([
    findNotificationsByUser(userId),
    countUnreadByUser(userId),
  ]);

  return { notifications, unreadCount };
};

export const markAsRead = async (userId: string, notificationId: string) => {
  if (!Types.ObjectId.isValid(notificationId)) {
    throw new AppError("Invalid notification ID", 400, "INVALID_ID");
  }

  const notification = await markNotificationAsRead(userId, notificationId);

  if (!notification) {
    throw new AppError("Notification not found", 404, "NOTIFICATION_NOT_FOUND");
  }

  return notification;
};

export const markAllAsRead = async (userId: string) => {
  const result = await markAllNotificationsAsRead(userId);

  return {
    updated: result.modifiedCount ?? 0,
  };
};

export const updateMyPreferences = async (
  userId: string,
  body: {
    pushNotifications?: boolean;
    emailUpdates?: boolean;
  },
) => {
  if (
    typeof body.pushNotifications !== "boolean" &&
    typeof body.emailUpdates !== "boolean"
  ) {
    throw new AppError(
      "No valid preference provided",
      400,
      "INVALID_PREFERENCE",
    );
  }

  const user = await findUserById(userId);

  if (!user) {
    throw new AppError("User not found", 404, "USER_NOT_FOUND");
  }

  const current = getPreferences(user);

  const preferences: Preferences = {
    pushNotifications:
      typeof body.pushNotifications === "boolean"
        ? body.pushNotifications
        : current.pushNotifications,
    emailUpdates:
      typeof body.emailUpdates === "boolean"
        ? body.emailUpdates
        : current.emailUpdates,
  };

  const updated = await updateUserById(userId, { preferences });

  return {
    preferences: (updated as any)?.preferences ?? preferences,
  };
};
