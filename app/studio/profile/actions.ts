"use server";

import { revalidatePath } from "next/cache";
import { getAuth } from "../../lib/auth";
import { AuthorFormError, readAuthorForm } from "../../lib/blog/author-form";
import { updateProfile } from "../../lib/blog/authors";
import { logAudit } from "../../lib/studio/audit";
import { assertStudioUser, StudioAccessError } from "../../lib/studio/session";

export type ProfileState = { ok?: boolean; error?: string };

export async function saveProfileAction(_state: ProfileState, form: FormData): Promise<ProfileState> {
  try {
    const user = await assertStudioUser();
    const patch = readAuthorForm(form);
    updateProfile(user.id, patch);
    if (patch.displayName !== user.name) await (await getAuth().$context).internalAdapter.updateUser(user.id, { name: patch.displayName });
    logAudit(user.id, "profile.update");
    revalidatePath("/studio/profile");
    return { ok: true };
  } catch (error) {
    if (error instanceof StudioAccessError) return { error: "You were signed out. Sign in again." };
    if (error instanceof AuthorFormError) return { error: error.message };
    console.error("Profile save failed", error);
    return { error: "Something went wrong on the server." };
  }
}
