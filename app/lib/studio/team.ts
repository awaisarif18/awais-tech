import "server-only";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { and, desc, eq, gt, isNull, sql } from "drizzle-orm";
import { siteUrl } from "../../content/seo";
import { getAuth, studioRoles, type StudioRole } from "../auth";
import { createProfile } from "../blog/authors";
import { getDb } from "../db";
import { auditLog, authors, invites, twoFactor, user } from "../db/schema";
import { logAudit } from "./audit";
import { emailInvite, emailReset } from "./notify";
import type { StudioUser } from "./session";

export class TeamError extends Error {}

const day = 24 * 60 * 60 * 1000;
const lifetimes = { invite: 7 * day, reset: day } as const;
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");
const baseUrl = () => (process.env.BETTER_AUTH_URL ?? siteUrl).replace(/\/$/, "");

export function isStudioRole(value: unknown): value is StudioRole {
  return studioRoles.includes(value as StudioRole);
}

export function checkPassword(password: string, confirm: string) {
  if (password.length < 12 || password.length > 128) throw new TeamError("Use a password of 12 to 128 characters.");
  if (password !== confirm) throw new TeamError("The two passwords don’t match.");
}

function issue(kind: "invite" | "reset", values: { email: string; name: string; role: string; userId?: string }, createdBy: string | null) {
  const token = randomBytes(32).toString("base64url");
  getDb().insert(invites).values({
    id: randomUUID(),
    tokenHash: hashToken(token),
    kind,
    ...values,
    createdBy,
    expiresAt: new Date(Date.now() + lifetimes[kind]),
  }).run();
  return `${baseUrl()}/studio/${kind}/${token}`;
}

/** Any earlier link of the same kind for the same person stops working. */
function revokeOpen(kind: "invite" | "reset", email: string) {
  getDb().update(invites).set({ revokedAt: new Date() })
    .where(and(eq(invites.kind, kind), eq(invites.email, email), isNull(invites.usedAt), isNull(invites.revokedAt))).run();
}

export async function createInvite(admin: StudioUser, input: { name: string; email: string; role: string }) {
  const name = input.name.trim().slice(0, 80);
  const email = input.email.trim().toLowerCase();
  if (!name || !emailPattern.test(email)) throw new TeamError("Enter a name and a valid email.");
  if (!isStudioRole(input.role)) throw new TeamError("Pick a role.");
  const ctx = await getAuth().$context;
  if (await ctx.internalAdapter.findUserByEmail(email)) throw new TeamError("Someone already has an account with that email.");
  revokeOpen("invite", email);
  const url = issue("invite", { email, name, role: input.role }, admin.id);
  logAudit(admin.id, "team.invite", email, input.role);
  return { url, email, emailed: await emailInvite({ to: email, name, role: input.role, url, invitedBy: admin.name }) };
}

export async function createResetLink(admin: StudioUser, userId: string) {
  const target = getDb().select().from(user).where(eq(user.id, userId)).get();
  if (!target) throw new TeamError("That account no longer exists.");
  revokeOpen("reset", target.email);
  const url = issue("reset", { email: target.email, name: target.name, role: target.role ?? "writer", userId }, admin.id);
  logAudit(admin.id, "team.reset-link", target.email);
  return { url, email: target.email, emailed: await emailReset({ to: target.email, name: target.name, url }) };
}

export function revokeInvite(admin: StudioUser, id: string) {
  getDb().update(invites).set({ revokedAt: new Date() }).where(and(eq(invites.id, id), isNull(invites.usedAt))).run();
  logAudit(admin.id, "team.invite-revoked", id);
}

/** A link that is still usable, or null. */
export function findLink(kind: "invite" | "reset", token: string) {
  if (!/^[A-Za-z0-9_-]{30,60}$/.test(token)) return null;
  return getDb().select().from(invites).where(and(
    eq(invites.tokenHash, hashToken(token)),
    eq(invites.kind, kind),
    isNull(invites.usedAt),
    isNull(invites.revokedAt),
    gt(invites.expiresAt, new Date()),
  )).get() ?? null;
}

/** Marks a link used. Only one request can win, so a link never works twice. */
function claim(id: string) {
  return getDb().update(invites).set({ usedAt: new Date() }).where(and(eq(invites.id, id), isNull(invites.usedAt), isNull(invites.revokedAt))).run().changes === 1;
}

const release = (id: string) => getDb().update(invites).set({ usedAt: null }).where(eq(invites.id, id)).run();

export async function acceptInvite(token: string, input: { name: string; password: string; confirm: string }) {
  const link = findLink("invite", token);
  if (!link) throw new TeamError("This invite link has expired or was already used. Ask for a new one.");
  checkPassword(input.password, input.confirm);
  const name = input.name.trim().slice(0, 80) || link.name;
  if (!claim(link.id)) throw new TeamError("This invite link was already used.");
  try {
    const ctx = await getAuth().$context;
    if (await ctx.internalAdapter.findUserByEmail(link.email)) throw new TeamError("An account with this email already exists. Sign in instead.");
    const created = await ctx.internalAdapter.createUser({ name, email: link.email, role: link.role, emailVerified: true }, { method: "admin" });
    await ctx.internalAdapter.linkAccount({ userId: created.id, providerId: "credential", accountId: created.id, password: await ctx.password.hash(input.password) });
    createProfile(created.id, name);
    logAudit(created.id, "team.invite-accepted", link.email, link.role);
    return { email: link.email };
  } catch (error) {
    release(link.id);
    throw error;
  }
}

export async function acceptReset(token: string, input: { password: string; confirm: string }) {
  const link = findLink("reset", token);
  if (!link?.userId) throw new TeamError("This reset link has expired or was already used. Ask for a new one.");
  checkPassword(input.password, input.confirm);
  if (!claim(link.id)) throw new TeamError("This reset link was already used.");
  const ctx = await getAuth().$context;
  const hash = await ctx.password.hash(input.password);
  if (await ctx.internalAdapter.findCredentialAccount(link.userId)) await ctx.internalAdapter.updatePassword(link.userId, hash);
  else await ctx.internalAdapter.linkAccount({ userId: link.userId, providerId: "credential", accountId: link.userId, password: hash });
  await ctx.internalAdapter.deleteUserSessions(link.userId);
  logAudit(link.userId, "team.password-reset", link.email);
  return { email: link.email };
}

/** Turns off 2FA so a person who lost their phone can set it up again at next sign-in. */
export async function resetTwoFactor(admin: StudioUser, member: { id: string; email: string }) {
  const userId = member.id;
  const db = getDb();
  db.transaction(() => {
    db.delete(twoFactor).where(eq(twoFactor.userId, userId)).run();
    db.update(user).set({ twoFactorEnabled: false }).where(eq(user.id, userId)).run();
  });
  const ctx = await getAuth().$context;
  await ctx.internalAdapter.deleteUserSessions(userId);
  logAudit(admin.id, "team.2fa-reset", member.email);
}

export function listTeam() {
  const db = getDb();
  const lastSignIn = db.select({ userId: auditLog.userId, at: sql<number>`max(${auditLog.at})`.as("at") })
    .from(auditLog).where(eq(auditLog.action, "auth.sign-in")).groupBy(auditLog.userId).as("last_sign_in");
  const members = db
    .select({
      id: user.id, name: user.name, email: user.email, role: user.role, banned: user.banned,
      twoFactorEnabled: user.twoFactorEnabled, createdAt: user.createdAt, lastSignIn: lastSignIn.at, isOwner: authors.isOwner,
    })
    .from(user)
    .leftJoin(lastSignIn, eq(lastSignIn.userId, user.id))
    .leftJoin(authors, eq(authors.userId, user.id))
    .orderBy(user.createdAt)
    .all();
  const pending = db.select().from(invites)
    .where(and(eq(invites.kind, "invite"), isNull(invites.usedAt), isNull(invites.revokedAt), gt(invites.expiresAt, new Date())))
    .orderBy(desc(invites.createdAt)).all();
  return { members, pending };
}

export function getMember(userId: string) {
  return getDb().select({ id: user.id, email: user.email, role: user.role, isOwner: authors.isOwner })
    .from(user).leftJoin(authors, eq(authors.userId, user.id)).where(eq(user.id, userId)).get();
}

export function listActivity(filter: { userId?: string; limit?: number } = {}) {
  const query = getDb()
    .select({ id: auditLog.id, at: auditLog.at, action: auditLog.action, target: auditLog.target, detail: auditLog.detail, userName: user.name, userId: auditLog.userId })
    .from(auditLog)
    .leftJoin(user, eq(auditLog.userId, user.id))
    .orderBy(desc(auditLog.id))
    .limit(filter.limit ?? 300);
  return (filter.userId ? query.where(eq(auditLog.userId, filter.userId)) : query).all();
}
