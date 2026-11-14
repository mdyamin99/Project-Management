import { Schema, model } from "mongoose";

const userSchema = new Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 100,
    },

    username: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
      minlength: 3,
      maxlength: 30,
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },

    password: { type: String, select: false },

    isEmailVerified: { type: Boolean, default: true },

    avatarUrl: { type: String, default: null },

    preferences: {
      pushNotifications: { type: Boolean, default: true },
      emailUpdates: { type: Boolean, default: true },
    },

    googleId: { type: String, unique: true, sparse: true, select: false },
    githubId: { type: String, unique: true, sparse: true, select: false },
    linkedinId: { type: String, unique: true, sparse: true, select: false },

    refreshToken: { type: String, select: false },
    forgotPasswordToken: { type: String, select: false },
    forgotPasswordExpiry: { type: Date, select: false },
    emailVerificationToken: { type: String, select: false },
    emailVerificationExpiry: { type: Date, select: false },

    pendingEmail: { type: String, lowercase: true, trim: true, select: false },
    emailChangeCodeHash: { type: String, select: false },
    emailChangeExpiry: { type: Date, select: false },
  },
  { timestamps: true },
);

export const User = model("User", userSchema);
