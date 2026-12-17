"use client";

export type UploadResult = { id: string; url: string; width: number; height: number; alt: string; name: string; folderId: string | null; duplicate: boolean };

const folderKey = "studio.mediaFolder";

/** The folder uploads from the editor go to: the last one used in the library. */
export function lastUsedFolder(): string | null {
  try {
    return window.localStorage.getItem(folderKey) || null;
  } catch {
    return null;
  }
}

export function rememberFolder(folderId: string | null) {
  try {
    if (folderId) window.localStorage.setItem(folderKey, folderId);
    else window.localStorage.removeItem(folderKey);
  } catch {
    // Private browsing: nothing to remember.
  }
}

/** Uploads one image. Shared by the library, the editor and the profile page. */
export async function uploadImage(file: File, options: { alt?: string; folderId?: string | null } = {}): Promise<UploadResult> {
  const body = new FormData();
  body.set("file", file);
  body.set("alt", options.alt ?? "");
  const folderId = options.folderId === undefined ? lastUsedFolder() : options.folderId;
  if (folderId) body.set("folderId", folderId);
  const response = await fetch("/api/studio/media", { method: "POST", body });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error ?? "Upload failed.");
  return data as UploadResult;
}
