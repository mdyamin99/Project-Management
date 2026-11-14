import { Notification } from "../models/notification.model.js";
import type { NotificationType } from "../models/notification.model.js";

export const createNotification = async (data: {
  user: string;
  project?: string;
  type: NotificationType;
  title: string;
  message: string;
}) => {
  return Notification.create({
    ...data,
    project: data.project || null,
  });
};

export const findNotificationsByUser = async (userId: string, limit = 20) => {
  return Notification.find({ user: userId })
    .sort({ createdAt: -1 })
    .limit(limit)
    .exec();
};

export const countUnreadByUser = async (userId: string) => {
  return Notification.countDocuments({
    user: userId,
    read: false,
  }).exec();
};

export const markNotificationAsRead = async (
  userId: string,
  notificationId: string,
) => {
  return Notification.findOneAndUpdate(
    { _id: notificationId, user: userId },
    { $set: { read: true } },
    { new: true },
  ).exec();
};

export const markAllNotificationsAsRead = async (userId: string) => {
  return Notification.updateMany(
    { user: userId, read: false },
    { $set: { read: true } },
  ).exec();
};
