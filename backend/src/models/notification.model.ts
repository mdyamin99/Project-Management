import { Schema, model, Types } from "mongoose";

export type NotificationType =
  | "TASK_CREATED"
  | "TASK_UPDATED"
  | "COMMENT_CREATED"
  | "MEMBER_ADDED"
  | "SYSTEM";

export interface INotification {
  user: Types.ObjectId;
  project: Types.ObjectId | null;
  type: NotificationType;
  title: string;
  message: string;
  read: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const notificationSchema = new Schema<INotification>(
  {
    user: {
      type: Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    project: {
      type: Types.ObjectId,
      ref: "Project",
      default: null,
      index: true,
    },

    type: {
      type: String,
      enum: [
        "TASK_CREATED",
        "TASK_UPDATED",
        "COMMENT_CREATED",
        "MEMBER_ADDED",
        "SYSTEM",
      ],
      default: "SYSTEM",
      index: true,
    },

    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },

    message: {
      type: String,
      required: true,
      trim: true,
      maxlength: 500,
    },

    read: {
      type: Boolean,
      default: false,
      index: true,
    },
  },
  { timestamps: true },
);

export const Notification = model<INotification>(
  "Notification",
  notificationSchema,
);
