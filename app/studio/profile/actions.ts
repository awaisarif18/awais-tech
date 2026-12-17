"use server";

import { revalidatePath } from "next/cache";
import { getAuth } from "../../lib/auth";
import { updateProfile } from "../../lib/blog/authors";
import type { AuthorLinks } from "../../lib/db/schema";
import { logAudit } from "../../lib/studio/audit";
import { getMedia } from "../../lib/studio/media";
import { assertStudioUser, StudioAccessError } from "../../lib/studio/session";

export type ProfileState = { ok?: boolean; error?: string };

const linkFields = ["website", "linkedin", "x", "github"] as const;

function cleanUrl(value: FormDataEntryValue | null) {
  const text = String(value ?? "").trim();
  if (!text) return undefined;
  try {
    const url = new URL(text);
    if (url.protocol !== "https:" && url.protocol !== "http:") throw new Error();
    return url.toString().slice(0, 300);
  } catch {
    throw new Error(`“${text.slice(0, 60)}” isn’t a full web address. Start it with https://`);
  }
}

export async function saveProfileAction(_state: ProfileState, form: FormData): Promise<ProfileState> {
  try {
    const user = await assertStudioUser();
    const displayName = String(form.get("displayName") ?? "").trim().slice(0, 80);
    if (!displayName) return { error: "Enter the name readers should see." };
    const avatarMediaId = String(form.get("avatarMediaId") ?? "") || null;
    if (avatarMediaId && !getMedia(avatarMediaId)) return { error: "That photo no longer exists. Pick another." };
    const links: AuthorLinks = {};
    for (const field of linkFields) {
      const url = cleanUrl(form.get(field));
      if (url) links[field] = url;
    }
    updateProfile(user.id, {
      displayName,
      jobTitle: String(form.get("jobTitle") ?? "").trim().slice(0, 80),
      bio: String(form.get("bio") ?? "").trim().slice(0, 300),
      avatarMediaId,
      links,
    });
    if (displayName !== user.name) await (await getAuth().$context).internalAdapter.updateUser(user.id, { name: displayName });
    logAudit(user.id, "profile.update");
    revalidatePath("/studio/profile");
    return { ok: true };
  } catch (error) {
    if (error instanceof StudioAccessError) return { error: "You were signed out. Sign in again." };
    if (error instanceof Error && error.message.includes("web address")) return { error: error.message };
    console.error("Profile save failed", error);
    return { error: "Something went wrong on the server." };
  }
}
