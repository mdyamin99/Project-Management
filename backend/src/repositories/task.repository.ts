import { Task } from "../models/task.model.js";

const ASSIGNED_USER_FIELDS = "name email";

export const createTask = async (data: {
  title: string;
  description?: string;
  project: string;
  assignedUser?: string;
  status?: "TODO" | "IN_PROGRESS" | "DONE";
  priority?: "LOW" | "MEDIUM" | "HIGH";
  dueDate?: Date;
}) => {
  const task = await Task.create(data);

  return task.populate("assignedUser", ASSIGNED_USER_FIELDS);
};

export const findTaskById = async (taskId: string) => {
  return Task.findById(taskId)
    .populate("assignedUser", ASSIGNED_USER_FIELDS)
    .exec();
};

export const findTasksByProject = async (
  projectId: string,
  filters?: {
    search?: string;
    status?: "TODO" | "IN_PROGRESS" | "DONE";
    priority?: "LOW" | "MEDIUM" | "HIGH";
    assignedUser?: string;
  },
) => {
  const query: Record<string, unknown> = {
    project: projectId,
  };

  if (filters?.search) {
    query.$or = [
      { title: { $regex: filters.search, $options: "i" } },
      { description: { $regex: filters.search, $options: "i" } },
    ];
  }

  if (filters?.status) {
    query.status = filters.status;
  }

  if (filters?.priority) {
    query.priority = filters.priority;
  }

  if (filters?.assignedUser) {
    query.assignedUser = filters.assignedUser;
  }

  return Task.find(query)
    .populate("assignedUser", ASSIGNED_USER_FIELDS)
    .sort({ createdAt: -1 })
    .exec();
};

export const updateTask = async (
  taskId: string,
  data: {
    title?: string;
    description?: string;
    assignedUser?: string | null;
    status?: "TODO" | "IN_PROGRESS" | "DONE";
    priority?: "LOW" | "MEDIUM" | "HIGH";
    dueDate?: Date | null;
  },
) => {
  return Task.findByIdAndUpdate(
    taskId,
    { $set: data },
    {
      new: true,
      runValidators: true,
    },
  )
    .populate("assignedUser", ASSIGNED_USER_FIELDS)
    .exec();
};

export const deleteTask = async (taskId: string) => {
  return Task.findByIdAndDelete(taskId).exec();
};
