import { User } from "../models/user.model.js";

export const findUserByEmail = async (email: string) => {
  return User.findOne({ email: email.toLowerCase().trim() }).exec();
};

export const findUserByEmailWithPassword = async (email: string) => {
  return User.findOne({ email: email.toLowerCase().trim() })
    .select("+password")
    .exec();
};

export const findUserByUsername = async (username: string) => {
  return User.findOne({ username: username.toLowerCase().trim() }).exec();
};

export const findUserById = async (userId: string) => {
  return User.findById(userId).exec();
};

export const findUserByIdWithPassword = async (userId: string) => {
  return User.findById(userId).select("+password").exec();
};

export const findUserByIdWithEmailVerifyFields = async (userId: string) => {
  return User.findById(userId)
    .select("+emailVerificationToken +emailVerificationExpiry")
    .exec();
};

export const findUserByIdWithEmailChangeFields = async (userId: string) => {
  return User.findById(userId)
    .select("+pendingEmail +emailChangeCodeHash +emailChangeExpiry")
    .exec();
};

export const findUserByGoogleId = async (googleId: string) => {
  return User.findOne({ googleId }).select("+googleId").exec();
};

export const findUserByGithubId = async (githubId: string) => {
  return User.findOne({ githubId }).select("+githubId").exec();
};

export const findUserByLinkedinId = async (linkedinId: string) => {
  return User.findOne({ linkedinId }).select("+linkedinId").exec();
};

export const updateUserById = async (
  userId: string,
  data: Record<string, unknown>,
) => {
  return User.findByIdAndUpdate(userId, data, { new: true }).exec();
};

export const createUser = async (data: {
  name: string;
  username: string;
  email: string;

  password?: string;

  googleId?: string;
  githubId?: string;
  linkedinId?: string;

  isEmailVerified?: boolean;
}) => {
  return User.create({
    ...data,
    name: data.name.trim(),
    username: data.username.toLowerCase().trim(),
    email: data.email.toLowerCase().trim(),
  });
};

export const findUserByEmailWithResetFields = async (email: string) => {
  return User.findOne({ email: email.toLowerCase().trim() })
    .select("+forgotPasswordToken +forgotPasswordExpiry")
    .exec();
};