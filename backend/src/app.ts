import express from "express";
import helmetImport from "helmet";
import cors from "cors";
import { rateLimit } from "express-rate-limit";
import { pinoHttp } from "pino-http";
import passport from "passport";

import authRoutes from "./routes/auth.routes.js";
import projectRoutes from "./routes/project.routes.js";
import taskRoutes from "./routes/task.routes.js";
import commentRoutes from "./routes/comment.routes.js";
import dashboardRoutes from "./routes/dashboard.routes.js";
import notificationRoutes from "./routes/notification.routes.js";
import contactRoutes from "./routes/contact.routes.js";

import { logger } from "./utils/logger.js";
import { errorMiddleware } from "./middleware/error.middleware.js";
import { requestIdMiddleware } from "./middleware/request-id.middleware.js";
import os from "os";
import path from "path";

import { setupPassport } from "./config/passport.js";
import { connectDatabase } from "./config/database.js";

const app = express();

// Normalize helmet's default export (callable vs module namespace).
const helmet = ((helmetImport as unknown as { default?: unknown }).default ??
  helmetImport) as (options?: {
  crossOriginResourcePolicy?: {
    policy?: "same-origin" | "same-site" | "cross-origin";
  };
}) => express.RequestHandler;

let databaseConnection: Promise<void> | null = null;

app.use(async (_req, _res, next) => {
  try {
    if (!databaseConnection) {
      databaseConnection = connectDatabase().catch((error) => {
        databaseConnection = null;
        throw error;
      });
    }

    await databaseConnection;
    next();
  } catch (error) {
    next(error);
  }
});

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 100,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many requests, please try again later",
    error: {
      code: "RATE_LIMIT_EXCEEDED",
    },
  },
});

app.disable("x-powered-by");

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
  }),
);

app.use(
  cors({
    origin: process.env.FRONTEND_URL || "http://localhost:5173",
    credentials: true,
  }),
);

app.use(express.json());

app.use(requestIdMiddleware);

app.use(
  pinoHttp({
    logger,
    customProps: (req) => ({
      requestId: req.headers["x-request-id"],
    }),
  }),
);

app.get("/health", (_req, res) => {
  res.status(200).json({
    status: "ok",
    service: "project-management-api",
  });
});

app.use("/api", apiLimiter);

setupPassport();
app.use(passport.initialize());

app.use("/api/auth", authRoutes);
app.use("/api/contact", contactRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/projects", projectRoutes);
app.use("/api", taskRoutes);
app.use("/api/projects", commentRoutes);
app.use("/api/notifications", notificationRoutes);

app.use(
  "/uploads",
  express.static(
    path.join(process.env.VERCEL ? os.tmpdir() : process.cwd(), "uploads"),
  ),
);

app.use(errorMiddleware);

export default app;
