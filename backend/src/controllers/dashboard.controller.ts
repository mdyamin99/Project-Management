import { Response } from "express";
import type { Request } from "express";

import { getDashboardSummary } from "../services/dashboard.service.js";
import { AppError } from "../utils/app-error.js";

export const getSummary = async (req: Request, res: Response) => {
  if (!req.user) {
    throw new AppError(
      "Authentication required",
      401,
      "AUTHENTICATION_REQUIRED",
    );
  }

  const summary = await getDashboardSummary(req.user.id);

  return res.status(200).json({
    success: true,
    message: "Dashboard summary loaded",
    data: summary,
  });
};
