import { Request, Response, NextFunction } from "express";
import { ZodError } from "zod";
import { AppError } from "../utils/app-error.js";
import { logger } from "../utils/logger.js";
import * as Sentry from "@sentry/node";

export const errorMiddleware = (
  err: unknown,
  req: Request,
  res: Response,
  _next: NextFunction,
) => {
  if (err instanceof ZodError) {
    logger.warn(
      {
        requestId: req.requestId,
        method: req.method,
        path: req.originalUrl,
        error: err.flatten(),
      },
      "Request validation failed",
    );

    return res.status(400).json({
      success: false,
      message: "Validation failed",
      error: {
        code: "VALIDATION_ERROR",
        details: err.flatten(),
      },
    });
  }

  if (err instanceof AppError) {
    logger.warn(
      {
        requestId: req.requestId,
        method: req.method,
        path: req.originalUrl,
        statusCode: err.statusCode,
        code: err.code,
      },
      err.message,
    );

    return res.status(err.statusCode).json({
      success: false,
      message: err.message,
      error: {
        code: err.code,
      },
    });
  }

  Sentry.captureException(err);

  logger.error(
    {
      requestId: req.requestId,
      method: req.method,
      path: req.originalUrl,
      err,
    },
    "Unhandled server error",
  );

  return res.status(500).json({
    success: false,
    message: "Internal server error",
    error: {
      code: "INTERNAL_SERVER_ERROR",
    },
  });
};
