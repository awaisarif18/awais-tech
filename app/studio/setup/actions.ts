"use server";

import { createHash, timingSafeEqual } from "node:crypto";
import { redirect } from "next/navigation";
import { getAuth } from "../../lib/auth";
import { createProfile } from "../../lib/blog/authors";
import { logAudit } from "../../lib/studio/audit";

export type SetupState = { error?: string };

function matches(given: string, expected: string) {
  const a = createHash("sha256").update(given).digest();
  const b = createHash("sha256").update(expected).digest();
  return timingSafeEqual(a, b);
}

/** Creates the first admin. Works only while there are no users and the setup token is set. */
export async function createFirstAdmin(_state: SetupState, form: FormData): Promise<SetupState> {
  const token = process.env.STUDIO_SETUP_TOKEN;
  if (!token) return { error: "Setup is turned off on this server." };
  if (!matches(String(form.get("token") ?? ""), token)) return { error: "The setup token is wrong." };

  const name = String(form.get("name") ?? "").trim();
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");
  if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: "Enter your name and a valid email." };
  if (password.length < 12 || password.length > 128) return { error: "Use a password of 12 to 128 characters." };

  const ctx = await getAuth().$context;
  if (await ctx.internalAdapter.countTotalUsers() > 0) return { error: "An admin already exists. Sign in instead." };

  const user = await ctx.internalAdapter.createUser({ name, email, role: "admin", emailVerified: true }, { method: "admin" });
  await ctx.internalAdapter.linkAccount({
    userId: user.id,
    providerId: "credential",
    accountId: user.id,
    password: await ctx.password.hash(password),
  });
  createProfile(user.id, name, true);
  logAudit(user.id, "setup.first-admin", user.id);
  redirect("/studio/login?setup=done");
}
