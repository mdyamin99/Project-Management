import { Comment } from "../models/comment.model.js";

const AUTHOR_FIELDS = "name email avatarUrl";

export const createComment = async (data: {
  content: string;
  task: string;
  author: string;
}) => {
  const comment = await Comment.create(data);

  return comment.populate("author", AUTHOR_FIELDS);
};

export const findCommentsByTask = async (taskId: string) => {
  return Comment.find({
    task: taskId,
  })
    .populate("author", AUTHOR_FIELDS)
    .sort({ createdAt: 1 })
    .exec();
};

export const findCommentById = async (commentId: string) => {
  return Comment.findById(commentId).exec();
};

export const deleteComment = async (commentId: string) => {
  return Comment.findByIdAndDelete(commentId).exec();
};
