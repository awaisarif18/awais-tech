"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { getAuth, type StudioRole } from "../../lib/auth";
import { logAudit } from "../../lib/studio/audit";
import { assertStudioUser, can, StudioAccessError, type StudioUser } from "../../lib/studio/session";
import { createInvite, createResetLink, getMember, isStudioRole, resetTwoFactor, revokeInvite, TeamError } from "../../lib/studio/team";

export type TeamResult = { ok: true; url?: string } | { ok: false; error: string };

async function asAdmin<T extends object>(work: (admin: StudioUser) => Promise<T | void>): Promise<TeamResult> {
  try {
    const admin = await assertStudioUser();
    if (!can.manageUsers(admin)) throw new TeamError("Only admins can manage the team.");
    const result = await work(admin);
    revalidatePath("/studio/team");
    return { ok: true, ...(result ?? {}) };
  } catch (error) {
    if (error instanceof TeamError) return { ok: false, error: error.message };
    if (error instanceof StudioAccessError) return { ok: false, error: "You were signed out. Sign in again." };
    console.error("Team action failed", error);
    return { ok: false, error: "Something went wrong on the server." };
  }
}

/** Nobody changes their own access, and only the owner can change the owner's. */
async function target(admin: StudioUser, userId: string) {
  const member = getMember(String(userId));
  if (!member) throw new TeamError("That account no longer exists.");
  if (member.id === admin.id) throw new TeamError("You can’t change your own access. Ask another admin.");
  if (member.isOwner) throw new TeamError("The site owner’s access can’t be changed here.");
  return member;
}

export async function inviteAction(_state: TeamResult | null, form: FormData): Promise<TeamResult> {
  return asAdmin(async (admin) => ({
    url: await createInvite(admin, { name: String(form.get("name") ?? ""), email: String(form.get("email") ?? ""), role: String(form.get("role") ?? "") }),
  }));
}

export async function resetLinkAction(userId: string) {
  return asAdmin(async (admin) => {
    const member = getMember(String(userId));
    if (member?.isOwner && member.id !== admin.id) throw new TeamError("The site owner’s password can’t be reset here.");
    return { url: await createResetLink(admin, String(userId)) };
  });
}

export async function setRoleAction(userId: string, role: string) {
  return asAdmin(async (admin) => {
    const member = await target(admin, userId);
    if (!isStudioRole(role)) throw new TeamError("Unknown role.");
    await getAuth().api.setRole({ body: { userId: member.id, role: role as StudioRole }, headers: await headers() });
    logAudit(admin.id, "team.role", member.email, role);
  });
}

export async function suspendAction(userId: string, suspend: boolean) {
  return asAdmin(async (admin) => {
    const member = await target(admin, userId);
    const auth = getAuth();
    if (suspend) await auth.api.banUser({ body: { userId: member.id, banReason: "Suspended in the studio" }, headers: await headers() });
    else await auth.api.unbanUser({ body: { userId: member.id }, headers: await headers() });
    logAudit(admin.id, suspend ? "team.suspend" : "team.restore", member.email);
  });
}

export async function signOutEverywhereAction(userId: string) {
  return asAdmin(async (admin) => {
    const member = await target(admin, userId);
    await getAuth().api.revokeUserSessions({ body: { userId: member.id }, headers: await headers() });
    logAudit(admin.id, "team.sign-out", member.email);
  });
}

export async function resetTwoFactorAction(userId: string) {
  return asAdmin(async (admin) => {
    const member = await target(admin, userId);
    await resetTwoFactor(admin, member);
  });
}

export async function revokeInviteAction(id: string) {
  return asAdmin(async (admin) => revokeInvite(admin, String(id)));
}
