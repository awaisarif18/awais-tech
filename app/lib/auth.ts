import "server-only";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { admin, twoFactor } from "better-auth/plugins";
import { createAccessControl } from "better-auth/plugins/access";
import { adminAc, defaultStatements } from "better-auth/plugins/admin/access";
import { getDb } from "./db";
import * as schema from "./db/schema";
import { logAudit } from "./studio/audit";

const ac = createAccessControl(defaultStatements);
const accessRoles = {
  admin: ac.newRole({ ...adminAc.statements }),
  editor: ac.newRole({ user: [], session: [] }),
  writer: ac.newRole({ user: [], session: [] }),
};

export const studioRoles = ["admin", "editor", "writer"] as const;
export type StudioRole = (typeof studioRoles)[number];

function createAuth() {
  const production = process.env.NODE_ENV === "production";
  return betterAuth({
    appName: "Awais Arif Studio",
    baseURL: process.env.BETTER_AUTH_URL,
    secret: process.env.BETTER_AUTH_SECRET,
    database: drizzleAdapter(getDb(), { provider: "sqlite", schema }),
    emailAndPassword: {
      enabled: true,
      disableSignUp: true,
      minPasswordLength: 12,
      maxPasswordLength: 128,
    },
    session: {
      expiresIn: 60 * 60 * 24 * 7,
      updateAge: 60 * 60 * 24,
    },
    rateLimit: {
      enabled: production,
      storage: "database",
      window: 60,
      max: 120,
      customRules: {
        "/sign-in/email": { window: 60, max: 5 },
        "/two-factor/*": { window: 60, max: 5 },
      },
    },
    advanced: {
      useSecureCookies: production,
    },
    databaseHooks: {
      session: {
        create: {
          // Sign-ins show on the Team and Activity pages.
          after: async (session) => logAudit(session.userId, "auth.sign-in", "", session.ipAddress ?? ""),
        },
      },
    },
    plugins: [
      admin({
        ac,
        roles: accessRoles,
        defaultRole: "writer",
        adminRoles: ["admin"],
      }),
      twoFactor({ issuer: "Awais Arif Studio" }),
      nextCookies(),
    ],
  });
}

type Auth = ReturnType<typeof createAuth>;
const globalForAuth = globalThis as unknown as { studioAuth?: Auth };

/** Created on first use so the build never opens the database. */
export function getAuth(): Auth {
  globalForAuth.studioAuth ??= createAuth();
  return globalForAuth.studioAuth;
}
