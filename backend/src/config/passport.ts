import passport from "passport";
import { Strategy as GoogleStrategy } from "passport-google-oauth20";
import { Strategy as GitHubStrategy } from "passport-github2";

import { findOrCreateOAuthUser } from "../services/oauth.service.js";

type Done = (err: any, user?: any, info?: any) => void;

function configured(...names: string[]) {
  return names.every((name) => Boolean(process.env[name]));
}

export function setupPassport() {
  if (configured("GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET", "GOOGLE_CALLBACK_URL")) {
    passport.use(
      new GoogleStrategy(
        {
          clientID: process.env.GOOGLE_CLIENT_ID!,
          clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
          callbackURL: process.env.GOOGLE_CALLBACK_URL!,
        },
        async (
          _accessToken: string,
          _refreshToken: string,
          profile: any,
          done: Done,
        ) => {
          void _accessToken;
          void _refreshToken;

          try {
            const email = profile.emails?.[0]?.value ?? null;
            const name = profile.displayName ?? null;

            const user = await findOrCreateOAuthUser({
              provider: "google",
              providerId: profile.id,
              email,
              name,
            });

            return done(null, user);
          } catch (e) {
            return done(e);
          }
        },
      ),
    );
  }

  if (configured("GITHUB_CLIENT_ID", "GITHUB_CLIENT_SECRET", "GITHUB_CALLBACK_URL")) {
    passport.use(
      new GitHubStrategy(
        {
          clientID: process.env.GITHUB_CLIENT_ID!,
          clientSecret: process.env.GITHUB_CLIENT_SECRET!,
          callbackURL: process.env.GITHUB_CALLBACK_URL!,
        },
        async (
          _accessToken: string,
          _refreshToken: string,
          profile: any,
          done: Done,
        ) => {
          void _accessToken;
          void _refreshToken;

          try {
            const email = profile.emails?.[0]?.value ?? null;
            const name = profile.displayName ?? profile.username ?? null;

            const user = await findOrCreateOAuthUser({
              provider: "github",
              providerId: profile.id,
              email,
              name,
            });

            return done(null, user);
          } catch (e) {
            return done(e);
          }
        },
      ),
    );
  }
}
