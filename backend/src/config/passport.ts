import passport from "passport";
import { Strategy as GoogleStrategy } from "passport-google-oauth20";
import { Strategy as GitHubStrategy } from "passport-github2";

import { findOrCreateOAuthUser } from "../services/oauth.service.js";

type Done = (err: any, user?: any, info?: any) => void;

function required(name: string) {
  const v = process.env[name];
  if (!v) throw new Error(`${name} is not configured`);
  return v;
}

export function setupPassport() {
  passport.use(
    new GoogleStrategy(
      {
        clientID: required("GOOGLE_CLIENT_ID"),
        clientSecret: required("GOOGLE_CLIENT_SECRET"),
        callbackURL: required("GOOGLE_CALLBACK_URL"),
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

  passport.use(
    new GitHubStrategy(
      {
        clientID: required("GITHUB_CLIENT_ID"),
        clientSecret: required("GITHUB_CLIENT_SECRET"),
        callbackURL: required("GITHUB_CALLBACK_URL"),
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
