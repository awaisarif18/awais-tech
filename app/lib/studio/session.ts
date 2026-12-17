import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { getAuth, studioRoles, type StudioRole } from "../auth";

export type StudioUser = {
  id: string;
  name: string;
  email: string;
  role: StudioRole;
  twoFactorEnabled: boolean;
};

function toRole(value: unknown): StudioRole {
  return studioRoles.includes(value as StudioRole) ? (value as StudioRole) : "writer";
}

/** Validates the session against the database. Cached per request. */
export const getStudioUser = cache(async (): Promise<StudioUser | null> => {
  // Read the request first: during the build this bails out before the database is opened.
  const requestHeaders = await headers();
  const session = await getAuth().api.getSession({ headers: requestHeaders });
  if (!session || session.user.banned) return null;
  const { id, name, email, role, twoFactorEnabled } = session.user;
  return { id, name, email, role: toRole(role), twoFactorEnabled: Boolean(twoFactorEnabled) };
});

/** Everyone must turn on 2FA before they can use the studio. */
export function needsTwoFactor(user: StudioUser) {
  return !user.twoFactorEnabled;
}

/** For pages: sends anyone without a valid session to the login page. */
export async function requireStudioUser(options: { allowWithoutTwoFactor?: boolean } = {}) {
  const user = await getStudioUser();
  if (!user) redirect("/studio/login");
  if (!options.allowWithoutTwoFactor && needsTwoFactor(user)) redirect("/studio/security");
  return user;
}

export class StudioAccessError extends Error {}

/** For Server Actions and route handlers: throws instead of redirecting. */
export async function assertStudioUser() {
  const user = await getStudioUser();
  if (!user || needsTwoFactor(user)) throw new StudioAccessError("Not signed in");
  return user;
}

export const can = {
  publish: (user: StudioUser) => user.role === "admin" || user.role === "editor",
  editAnyPost: (user: StudioUser) => user.role === "admin" || user.role === "editor",
  manageUsers: (user: StudioUser) => user.role === "admin",
  /** Writers rename, move and edit alt text on their own uploads; editors and admins on any. */
  editMedia: (user: StudioUser, item: { uploadedBy: string | null }) => user.role !== "writer" || item.uploadedBy === user.id,
  reorderMedia: (user: StudioUser) => user.role !== "writer",
  manageFolders: (user: StudioUser) => user.role !== "writer",
  deleteFolders: (user: StudioUser) => user.role === "admin",
  deleteMedia: (user: StudioUser) => user.role === "admin",
};
