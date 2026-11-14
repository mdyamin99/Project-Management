import type { Request, Response } from "express";

import {
  getMyNotifications,
  markAsRead,
  markAllAsRead,
  updateMyPreferences,
} from "../services/notification.service.js";

import { AppError } from "../utils/app-error.js";

type NotificationParams = {
  notificationId: string;
};

const getAuthenticatedUserId = (req: Request): string => {
  if (!req.user) {
    throw new AppError(
      "Authentication required",
      401,
      "AUTHENTICATION_REQUIRED",
    );
  }

  return req.user.id;
};

export const listNotifications = async (req: Request, res: Response) => {
  const userId = getAuthenticatedUserId(req);

  const data = await getMyNotifications(userId);

  return res.status(200).json({
    success: true,
    message: "Notifications retrieved successfully",
    data,
  });
};

export const readNotification = async (
  req: Request<NotificationParams>,
  res: Response,
) => {
  const userId = getAuthenticatedUserId(req);

  const notification = await markAsRead(userId, req.params.notificationId);

  return res.status(200).json({
    success: true,
    message: "Notification marked as read",
    data: notification,
  });
};

export const readAllNotifications = async (req: Request, res: Response) => {
  const userId = getAuthenticatedUserId(req);

  const result = await markAllAsRead(userId);

  return res.status(200).json({
    success: true,
    message: "All notifications marked as read",
    data: result,
  });
};

export const updatePreferences = async (req: Request, res: Response) => {
  const userId = getAuthenticatedUserId(req);

  const data = await updateMyPreferences(userId, req.body ?? {});

  return res.status(200).json({
    success: true,
    message: "Preferences updated successfully",
    data,
  });
};
