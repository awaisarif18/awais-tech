"use server";

import { revalidatePath } from "next/cache";
import { AuthorFormError, readAuthorForm } from "../../lib/blog/author-form";
import { deleteGuestAuthor, saveGuestAuthor } from "../../lib/blog/authors";
import { logAudit } from "../../lib/studio/audit";
import { assertStudioUser, can, StudioAccessError } from "../../lib/studio/session";
import type { ProfileState } from "../profile/actions";

/** Creates (id null) or updates a guest author. Editors and admins only. */
export async function saveGuestAuthorAction(id: string | null, _state: ProfileState, form: FormData): Promise<ProfileState> {
  try {
    const user = await assertStudioUser();
    if (!can.publish(user)) return { error: "Only editors and admins can manage guest authors." };
    const patch = readAuthorForm(form);
    const savedId = saveGuestAuthor(id ? String(id) : null, patch, user.id);
    logAudit(user.id, id ? "author.update" : "author.create", savedId, patch.displayName);
    revalidatePath("/studio/authors");
    return { ok: true };
  } catch (error) {
    if (error instanceof StudioAccessError) return { error: "You were signed out. Sign in again." };
    if (error instanceof AuthorFormError) return { error: error.message };
    if (error instanceof Error && /guest authors/.test(error.message)) return { error: error.message };
    console.error("Guest author save failed", error);
    return { error: "Something went wrong on the server." };
  }
}

export async function deleteGuestAuthorAction(id: string): Promise<{ ok: boolean; error?: string }> {
  try {
    const user = await assertStudioUser();
    if (!can.publish(user)) return { ok: false, error: "Only editors and admins can manage guest authors." };
    deleteGuestAuthor(String(id));
    logAudit(user.id, "author.delete", String(id));
    revalidatePath("/studio/authors");
    return { ok: true };
  } catch (error) {
    if (error instanceof StudioAccessError) return { ok: false, error: "You were signed out. Sign in again." };
    return { ok: false, error: error instanceof Error ? error.message : "Something went wrong." };
  }
}
