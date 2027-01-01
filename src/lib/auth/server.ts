import { DatabaseSync } from "node:sqlite";

import { betterAuth } from "better-auth";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { admin, jwt } from "better-auth/plugins";

import { sendMail } from "./mailer";
import { profileError } from "./validation";

const HOUR = 60 * 60;
const baseURL = process.env.BETTER_AUTH_URL ?? "http://localhost:3000";

const optionalText = { type: "string", required: false } as const;

function openDatabase(): DatabaseSync {
  const database = new DatabaseSync(process.env.AUTH_DATABASE_PATH ?? "./auth.db");
  database.exec("PRAGMA busy_timeout = 5000");
  return database;
}

/** A provider is offered only when both of its credentials are configured. */
function socialProviders() {
  const { GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, FACEBOOK_CLIENT_ID, FACEBOOK_CLIENT_SECRET } =
    process.env;
  return {
    ...(GOOGLE_CLIENT_ID &&
      GOOGLE_CLIENT_SECRET && {
        google: {
          clientId: GOOGLE_CLIENT_ID,
          clientSecret: GOOGLE_CLIENT_SECRET,
          // Always ask which account, so a shared computer does not pick one.
          prompt: "select_account" as const,
          mapProfileToUser: (profile: { given_name?: string; family_name?: string }) => ({
            firstName: profile.given_name,
            lastName: profile.family_name,
          }),
        },
      }),
    ...(FACEBOOK_CLIENT_ID &&
      FACEBOOK_CLIENT_SECRET && {
        facebook: { clientId: FACEBOOK_CLIENT_ID, clientSecret: FACEBOOK_CLIENT_SECRET },
      }),
  };
}

/**
 * Identity lives here: accounts, passwords, sessions, profile and the admin
 * role. The Python API owns everything else and trusts the short-lived JWTs
 * signed by this instance, checking them against /api/auth/jwks.
 */
export const auth = betterAuth({
  appName: "Revline",
  baseURL,
  database: openDatabase(),

  user: {
    additionalFields: {
      firstName: optionalText,
      lastName: optionalText,
      phone: optionalText,
      address: optionalText,
      city: optionalText,
      country: optionalText,
      birthdate: optionalText,
    },
  },

  emailAndPassword: {
    enabled: true,
    requireEmailVerification: true,
    minPasswordLength: 10,
    resetPasswordTokenExpiresIn: HOUR,
    revokeSessionsOnPasswordReset: true,
    sendResetPassword: async ({ user, url }) => {
      sendMail({
        to: user.email,
        subject: "Reset your Revline password",
        text: `Choose a new password within the next hour:\n\n${url}\n\nIf you did not ask for this, ignore this email.`,
      });
    },
    onExistingUserSignUp: async ({ user }) => {
      sendMail({
        to: user.email,
        subject: "You already have a Revline account",
        text: `Someone tried to register with this address. If it was you, sign in or reset your password:\n\n${baseURL}/signin`,
      });
    },
  },

  emailVerification: {
    sendOnSignUp: true,
    // Signing in before activating sends a fresh link, so an expired one is
    // never a dead end.
    sendOnSignIn: true,
    expiresIn: 24 * HOUR,
    sendVerificationEmail: async ({ user, url }) => {
      // Set here because links re-sent at sign-in carry no destination.
      const link = new URL(url);
      link.searchParams.set("callbackURL", "/signin?verified=1");
      sendMail({
        to: user.email,
        subject: "Activate your Revline account",
        text: `Welcome to Revline. Activate your account within 24 hours:\n\n${link}`,
      });
    },
  },

  socialProviders: socialProviders(),

  hooks: {
    before: createAuthMiddleware(async (ctx) => {
      const signUp = ctx.path === "/sign-up/email";
      if (!signUp && ctx.path !== "/update-user") return;
      const message = profileError(ctx.body ?? {}, { signUp });
      if (message) throw new APIError("BAD_REQUEST", { message });
    }),
  },

  plugins: [
    admin(),
    jwt({
      jwt: {
        issuer: baseURL,
        audience: baseURL,
        // Short, because a ban or role change only reaches the Python API when
        // the next token is minted.
        expirationTime: "5m",
        definePayload: ({ user }) => ({
          email: user.email,
          name: user.name,
          role: user.role ?? "user",
        }),
      },
    }),
  ],
});
