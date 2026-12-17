"use server";

import { revalidatePath } from "next/cache";
import { logAudit } from "../../lib/studio/audit";
import { deleteMedia, getMedia, mediaInUse, updateAlt } from "../../lib/studio/media";
import { assertStudioUser, can } from "../../lib/studio/session";

export type MediaActionState = { error?: string; ok?: string };

export async function saveAlt(_state: MediaActionState, form: FormData): Promise<MediaActionState> {
  const user = await assertStudioUser();
  const item = getMedia(String(form.get("id")));
  if (!item) return { error: "That image no longer exists." };
  if (!can.editAnyPost(user) && item.uploadedBy !== user.id) return { error: "You can only edit your own uploads." };
  updateAlt(item.id, String(form.get("alt") ?? ""));
  revalidatePath("/studio/media");
  return { ok: "Saved" };
}

export async function removeMedia(_state: MediaActionState, form: FormData): Promise<MediaActionState> {
  const user = await assertStudioUser();
  const item = getMedia(String(form.get("id")));
  if (!item) return { error: "That image no longer exists." };
  if (!can.editAnyPost(user) && item.uploadedBy !== user.id) return { error: "You can only delete your own uploads." };
  if (mediaInUse(item)) return { error: "A post still uses this image. Remove it from the post first." };
  await deleteMedia(item);
  logAudit(user.id, "media.delete", item.id, item.fileName);
  revalidatePath("/studio/media");
  return { ok: "Deleted" };
}

/** Used by the editor's cover image field. */
export async function setMediaAlt(id: string, alt: string): Promise<MediaActionState> {
  const user = await assertStudioUser();
  const item = getMedia(String(id));
  if (!item) return { error: "That image no longer exists." };
  if (!can.editAnyPost(user) && item.uploadedBy !== user.id) return { error: "You can only edit your own uploads." };
  updateAlt(item.id, String(alt ?? ""));
  return { ok: "Saved" };
}
