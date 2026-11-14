import crypto from "crypto";
import { Request, Response } from "express";
import { AppError } from "../utils/app-error.js";
import { generateAccessToken } from "../utils/jwt.js";
import { findOrCreateOAuthUser } from "../services/oauth.service.js";

const stateStore = new Map<string, number>();
const STATE_TTL_MS = 10 * 60 * 1000; // 10 min

function required(name: string) {
  const v = process.env[name];
  if (!v) throw new Error(`${name} is not configured`);
  return v;
}

function cleanupStates() {
  const now = Date.now();
  for (const [k, t] of stateStore.entries()) {
    if (now - t > STATE_TTL_MS) stateStore.delete(k);
  }
}

export const startLinkedIn = async (_req: Request, res: Response) => {
  cleanupStates();

  const clientId = required("LINKEDIN_CLIENT_ID");
  const redirectUri = required("LINKEDIN_CALLBACK_URL");

  const state = crypto.randomBytes(16).toString("hex");
  stateStore.set(state, Date.now());

  const scope = encodeURIComponent("openid profile email");

  const url =
    `https://www.linkedin.com/oauth/v2/authorization` +
    `?response_type=code` +
    `&client_id=${encodeURIComponent(clientId)}` +
    `&redirect_uri=${encodeURIComponent(redirectUri)}` +
    `&scope=${scope}` +
    `&state=${encodeURIComponent(state)}`;

  return res.redirect(url);
};

export const linkedInCallback = async (req: Request, res: Response) => {
  const frontendUrl = process.env.FRONTEND_URL || "http://localhost:5173";

  const err = req.query.error as string | undefined;
  if (err) {
    return res.redirect(`${frontendUrl}/login?oauth=failed`);
  }

  const code = req.query.code as string | undefined;
  const state = req.query.state as string | undefined;

  if (!code || !state) {
    throw new AppError(
      "Invalid LinkedIn callback",
      400,
      "INVALID_OAUTH_CALLBACK",
    );
  }

  const ts = stateStore.get(state);
  stateStore.delete(state);
  if (!ts || Date.now() - ts > STATE_TTL_MS) {
    throw new AppError("Invalid state", 400, "INVALID_OAUTH_STATE");
  }

  const clientId = required("LINKEDIN_CLIENT_ID");
  const clientSecret = required("LINKEDIN_CLIENT_SECRET");
  const redirectUri = required("LINKEDIN_CALLBACK_URL");

  const tokenRes = await fetch(
    "https://www.linkedin.com/oauth/v2/accessToken",
    {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "authorization_code",
        code,
        redirect_uri: redirectUri,
        client_id: clientId,
        client_secret: clientSecret,
      }).toString(),
    },
  );

  const tokenJson: any = await tokenRes.json();
  if (!tokenRes.ok) {
    throw new AppError(
      tokenJson?.error_description || "LinkedIn token exchange failed",
      400,
      "LINKEDIN_TOKEN_EXCHANGE_FAILED",
    );
  }

  const accessToken = tokenJson.access_token as string | undefined;
  if (!accessToken) {
    throw new AppError("LinkedIn token missing", 400, "LINKEDIN_TOKEN_MISSING");
  }

  const userinfoRes = await fetch("https://api.linkedin.com/v2/userinfo", {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  const userinfo: any = await userinfoRes.json();
  if (!userinfoRes.ok) {
    throw new AppError(
      userinfo?.message || "LinkedIn userinfo failed",
      400,
      "LINKEDIN_USERINFO_FAILED",
    );
  }

  const providerId = userinfo.sub as string | undefined;
  const email = (userinfo.email as string | undefined) ?? null;
  const name = (userinfo.name as string | undefined) ?? null;

  if (!providerId) {
    throw new AppError("LinkedIn user id missing", 400, "LINKEDIN_SUB_MISSING");
  }

  const user = await findOrCreateOAuthUser({
    provider: "linkedin",
    providerId,
    email,
    name,
  });

  const ourAccessToken = generateAccessToken(String((user as any)._id));

  return res.redirect(
    `${frontendUrl}/oauth/callback#accessToken=${encodeURIComponent(ourAccessToken)}`,
  );
};
