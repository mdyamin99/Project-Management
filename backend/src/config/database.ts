import mongoose from "mongoose";

export const connectDatabase = async (uri?: string) => {
  const mongoUri = uri || process.env.MONGODB_URI;

  if (!mongoUri) {
    throw new Error("MONGODB_URI is not configured");
  }

  await mongoose.connect(mongoUri);

  console.log("MongoDB connected");
};

export const disconnectDatabase = async () => {
  await mongoose.disconnect();
};
