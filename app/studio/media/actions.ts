"use server";

import { revalidatePath } from "next/cache";
import { logAudit } from "../../lib/studio/audit";
import {
  cleanName, createFolder, deleteFolder, deleteMedia, findFolderByName, getFolder, getMedia, getMediaMany, listFolders, listLibrary,
  mediaUrl, mediaUsage, moveMedia, renameFolder, reorderFolders, reorderMedia, updateAlt, updateMedia,
} from "../../lib/studio/media";
import { assertStudioUser, can, StudioAccessError, type StudioUser } from "../../lib/studio/session";
import type { LibraryData, LibraryResult } from "./library-types";

class MediaError extends Error {}

async function run<T extends object>(work: (user: StudioUser) => T | Promise<T>): Promise<LibraryResult<T>> {
  try {
    const user = await assertStudioUser();
    const result = await work(user);
    revalidatePath("/studio/media");
    return { ok: true, ...result };
  } catch (error) {
    if (error instanceof MediaError) return { ok: false, error: error.message };
    if (error instanceof StudioAccessError) return { ok: false, error: "You were signed out. Sign in again." };
    console.error("Media action failed", error);
    return { ok: false, error: "Something went wrong on the server." };
  }
}

const ids = (value: unknown) => (Array.isArray(value) ? value.filter((id): id is string => typeof id === "string").slice(0, 500) : []);

/** The images a person may change, or an error naming the first one they can't. */
function editable(user: StudioUser, idList: string[]) {
  const items = getMediaMany(idList);
  if (!items.length) throw new MediaError("Those images no longer exist.");
  const blocked = items.find((item) => !can.editMedia(user, item));
  if (blocked) throw new MediaError(`You can only change images you uploaded. “${blocked.name}” was uploaded by someone else.`);
  return items;
}

function folderName(value: unknown) {
  const name = cleanName(String(value ?? "")).slice(0, 60);
  if (!name) throw new MediaError("Give the folder a name.");
  return name;
}

export async function loadLibraryAction(): Promise<LibraryResult<LibraryData>> {
  return run((user) => {
    const { folders, unsorted } = listFolders();
    return {
      folders,
      unsorted,
      permissions: {
        reorder: can.reorderMedia(user), manageFolders: can.manageFolders(user), deleteFolders: can.deleteFolders(user), deleteMedia: can.deleteMedia(user),
      },
      items: listLibrary().map(({ item, uploaderName, usedIn }) => ({
        id: item.id, url: mediaUrl(item), name: item.name, originalName: item.originalName, alt: item.alt, width: item.width, height: item.height,
        bytes: item.bytes, folderId: item.folderId, position: item.position, uploaderName, createdAt: item.createdAt.toISOString(),
        usedIn, canEdit: can.editMedia(user, item), mine: item.uploadedBy === user.id,
      })),
    };
  });
}

/** Saves name and alt text for one or many images (the list view's "Save all"). */
export async function saveMediaDetailsAction(updates: { id: string; name?: string; alt?: string }[]) {
  return run((user) => {
    const list = Array.isArray(updates) ? updates.slice(0, 500) : [];
    editable(user, list.map((update) => String(update.id)));
    for (const update of list) {
      updateMedia(String(update.id), {
        name: typeof update.name === "string" ? update.name : undefined,
        alt: typeof update.alt === "string" ? update.alt : undefined,
      });
    }
    logAudit(user.id, "media.edit", `${list.length} image${list.length === 1 ? "" : "s"}`);
    return { saved: list.length };
  });
}

/** "K2 trip" gives "K2 trip 1", "K2 trip 2"… in the order given. */
export async function renameManyAction(idList: string[], base: string) {
  return run((user) => {
    const name = cleanName(String(base ?? "")).slice(0, 100);
    if (!name) throw new MediaError("Type a name.");
    const list = ids(idList);
    editable(user, list);
    list.forEach((id, index) => updateMedia(id, { name: list.length === 1 ? name : `${name} ${index + 1}` }));
    logAudit(user.id, "media.rename", `${list.length} image${list.length === 1 ? "" : "s"}`, name);
    return { renamed: list.length };
  });
}

export async function moveMediaAction(idList: string[], folderId: string | null) {
  return run((user) => {
    const list = ids(idList);
    editable(user, list);
    const folder = folderId ? getFolder(String(folderId)) : null;
    if (folderId && !folder) throw new MediaError("That folder no longer exists.");
    moveMedia(list, folder?.id ?? null);
    logAudit(user.id, "media.move", `${list.length} image${list.length === 1 ? "" : "s"}`, folder?.name ?? "Unsorted");
    return { moved: list.length };
  });
}

export async function reorderMediaAction(idList: string[]) {
  return run((user) => {
    if (!can.reorderMedia(user)) throw new MediaError("Only editors and admins can change the order.");
    reorderMedia(ids(idList));
    return {};
  });
}

/** Admins only. Images a post or profile still uses are skipped and listed. */
export async function deleteMediaAction(idList: string[]) {
  return run(async (user) => {
    if (!can.deleteMedia(user)) throw new MediaError("Only admins can delete images.");
    const usage = mediaUsage();
    const skipped: { name: string; usedIn: string[] }[] = [];
    let deleted = 0;
    for (const item of getMediaMany(ids(idList))) {
      const uses = usage(item);
      if (uses.length) {
        skipped.push({ name: item.name, usedIn: uses.map((use) => use.label) });
        continue;
      }
      await deleteMedia(item);
      logAudit(user.id, "media.delete", item.name, item.fileName);
      deleted += 1;
    }
    return { deleted, skipped };
  });
}

export async function createFolderAction(name: string) {
  return run((user) => {
    if (!can.manageFolders(user)) throw new MediaError("Only editors and admins can create folders.");
    const clean = folderName(name);
    if (findFolderByName(clean)) throw new MediaError(`There’s already a folder called “${clean}”.`);
    const id = createFolder(clean, user.id);
    logAudit(user.id, "media.folder-create", clean);
    return { id };
  });
}

export async function renameFolderAction(id: string, name: string) {
  return run((user) => {
    if (!can.manageFolders(user)) throw new MediaError("Only editors and admins can rename folders.");
    const folder = getFolder(String(id));
    if (!folder) throw new MediaError("That folder no longer exists.");
    const clean = folderName(name);
    const clash = findFolderByName(clean);
    if (clash && clash.id !== folder.id) throw new MediaError(`There’s already a folder called “${clean}”.`);
    renameFolder(folder.id, clean);
    logAudit(user.id, "media.folder-rename", folder.name, clean);
    return {};
  });
}

export async function deleteFolderAction(id: string) {
  return run((user) => {
    if (!can.deleteFolders(user)) throw new MediaError("Only admins can delete folders.");
    const folder = getFolder(String(id));
    if (!folder) throw new MediaError("That folder no longer exists.");
    deleteFolder(folder.id);
    logAudit(user.id, "media.folder-delete", folder.name);
    return {};
  });
}

export async function reorderFoldersAction(idList: string[]) {
  return run((user) => {
    if (!can.manageFolders(user)) throw new MediaError("Only editors and admins can reorder folders.");
    reorderFolders(ids(idList));
    return {};
  });
}

/** Used by the editor's cover image field. */
export async function setMediaAlt(id: string, alt: string): Promise<{ error?: string; ok?: string }> {
  const user = await assertStudioUser();
  const item = getMedia(String(id));
  if (!item) return { error: "That image no longer exists." };
  if (!can.editMedia(user, item)) return { error: "You can only edit images you uploaded." };
  updateAlt(item.id, String(alt ?? ""));
  return { ok: "Saved" };
}
