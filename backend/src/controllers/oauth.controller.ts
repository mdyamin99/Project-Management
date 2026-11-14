import { Request, Response } from "express";
import { generateAccessToken } from "../utils/jwt.js";

export const oauthSuccess = async (req: Request, res: Response) => {
  const user: any = req.user;

  const accessToken = generateAccessToken(String(user._id));

  const frontendUrl = process.env.FRONTEND_URL || "http://localhost:5173";
  const redirectUrl = `${frontendUrl}/oauth/callback#accessToken=${encodeURIComponent(
    accessToken,
  )}`;

  return res.redirect(redirectUrl);
};

export const oauthFailure = async (_req: Request, res: Response) => {
  const frontendUrl = process.env.FRONTEND_URL || "http://localhost:5173";
  return res.redirect(`${frontendUrl}/login?oauth=failed`);
};
