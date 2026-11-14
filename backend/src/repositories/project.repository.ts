import { Project } from "../models/project.model.js";

export const createProject = async (data: {
  name: string;
  description?: string;
  owner: string;
}) => {
  return Project.create(data);
};

export const findProjectById = async (projectId: string) => {
  return Project.findById(projectId).exec();
};

export const findProjectByIdWithMembers = async (projectId: string) => {
  return Project.findById(projectId)
    .populate("members", "name email avatarUrl")
    .exec();
};

export const findProjectsByUser = async (userId: string) => {
  return Project.find({
    $or: [{ owner: userId }, { members: userId }],
  })
    .populate("members", "name email avatarUrl")
    .sort({ createdAt: -1 })
    .exec();
};

export const updateProject = async (
  projectId: string,
  data: {
    name?: string;
    description?: string;
  },
) => {
  return Project.findByIdAndUpdate(
    projectId,
    { $set: data },
    {
      new: true,
      runValidators: true,
    },
  ).exec();
};

export const deleteProject = async (projectId: string) => {
  return Project.findByIdAndDelete(projectId).exec();
};

export const addProjectMember = async (projectId: string, userId: string) => {
  return Project.findByIdAndUpdate(
    projectId,
    {
      $addToSet: {
        members: userId,
      },
    },
    {
      new: true,
      runValidators: true,
    },
  )
    .populate("members", "name email avatarUrl")
    .exec();
};

export const removeProjectMember = async (
  projectId: string,
  userId: string,
) => {
  return Project.findByIdAndUpdate(
    projectId,
    {
      $pull: {
        members: userId,
      },
    },
    {
      new: true,
      runValidators: true,
    },
  )
    .populate("members", "name email avatarUrl")
    .exec();
};
