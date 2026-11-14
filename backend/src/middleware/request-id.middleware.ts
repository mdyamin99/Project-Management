import { Request, Response, NextFunction } from "express";
import { randomUUID } from "node:crypto";

export const requestIdMiddleware = (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const requestId = req.header("x-request-id") || randomUUID();

  req.requestId = requestId;
  req.headers["x-request-id"] = requestId;

  res.setHeader("x-request-id", requestId);

  next();
};
