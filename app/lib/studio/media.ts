import "server-only";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { mkdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { asc, desc, eq, inArray, isNull, max, sql } from "drizzle-orm";
import sharp from "sharp";
import { slugify } from "../blog/content";
import { dataPaths, getDb } from "../db";
import { authors, media, mediaFolders, posts, user } from "../db/schema";

sharp.concurrency(1);

export const maxUploadBytes = 10 * 1024 * 1024;
const maxEdge = 2400;
/** Old uploads are `2026/12/<uuid>.webp`, new ones `2026/12/<name>-<6 hex>.webp`. */
const fileNamePattern = /^\d{4}\/\d{2}\/[a-z0-9][a-z0-9-]{0,90}\.webp$/;
const mediaInContent = /\/media\/(\d{4}\/\d{2}\/[a-z0-9][a-z0-9-]{0,90}\.webp)/g;

export type MediaItem = typeof media.$inferSelect;

export function mediaUrl(item: Pick<MediaItem, "fileName">) {
  return `/media/${item.fileName}`;
}

/** "awais_k2-summit.final.JPG" becomes "awais k2 summit.final". */
export function nameFromFile(fileName: string) {
  const base = fileName.replace(/\.[^.]*$/, "");
  return base.replace(/[_-]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 120);
}

export const cleanName = (name: string) => name.replace(/\s+/g, " ").trim().slice(0, 120);

export type UploadInput = { alt?: string; userId: string; originalName?: string; folderId?: string | null };

/**
 * Re-encodes any image to WebP, fixes rotation, strips metadata and caps the size.
 * The same file uploaded again returns the existing image instead of a copy.
 */
export async function saveUpload(input: Buffer, options: UploadInput): Promise<{ item: MediaItem; duplicate: boolean }> {
  const db = getDb();
  const sha256 = createHash("sha256").update(input).digest("hex");
  const existing = db.select().from(media).where(eq(media.sha256, sha256)).get();
  if (existing) return { item: existing, duplicate: true };

  const { data, info } = await sharp(input, { limitInputPixels: 60_000_000, failOn: "error" })
    .rotate()
    .resize({ width: maxEdge, height: maxEdge, fit: "inside", withoutEnlargement: true })
    .webp({ quality: 82 })
    .toBuffer({ resolveWithObject: true });

  const originalName = (options.originalName ?? "").slice(0, 200);
  const name = nameFromFile(originalName) || "Image";
  const folderId = options.folderId && db.select({ id: mediaFolders.id }).from(mediaFolders).where(eq(mediaFolders.id, options.folderId)).get() ? options.folderId : null;
  const now = new Date();
  const dir = `${now.getUTCFullYear()}/${String(now.getUTCMonth() + 1).padStart(2, "0")}`;
  const id = randomUUID();
  let fileName = "";
  for (let attempt = 0; attempt < 5; attempt += 1) {
    fileName = `${dir}/${slugify(name, 60) || "image"}-${randomBytes(3).toString("hex")}.webp`;
    const target = path.join(dataPaths.media, fileName);
    await mkdir(path.dirname(target), { recursive: true });
    try {
      await writeFile(target, data, { flag: "wx" });
      break;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "EEXIST" || attempt === 4) throw error;
    }
  }

  const last = db.select({ position: max(media.position) }).from(media)
    .where(folderId ? eq(media.folderId, folderId) : isNull(media.folderId)).get()?.position ?? 0;
  db.insert(media).values({
    id, fileName, name, originalName, folderId, position: last + 1, sha256, createdAt: now,
    width: info.width, height: info.height, bytes: info.size, alt: (options.alt ?? "").trim().slice(0, 300), uploadedBy: options.userId,
  }).run();
  return { item: db.select().from(media).where(eq(media.id, id)).get()!, duplicate: false };
}

export function listMedia(limit = 200) {
  return getDb().select().from(media).orderBy(desc(media.createdAt)).limit(limit).all();
}

export function getMedia(id: string) {
  return getDb().select().from(media).where(eq(media.id, id)).get();
}

export function getMediaMany(ids: string[]) {
  return ids.length ? getDb().select().from(media).where(inArray(media.id, ids)).all() : [];
}

export function updateAlt(id: string, alt: string) {
  getDb().update(media).set({ alt: alt.trim().slice(0, 300) }).where(eq(media.id, id)).run();
}

export function updateMedia(id: string, patch: { name?: string; alt?: string }) {
  const set: Partial<MediaItem> = {};
  if (patch.name !== undefined) set.name = cleanName(patch.name) || "Image";
  if (patch.alt !== undefined) set.alt = patch.alt.trim().slice(0, 300);
  if (Object.keys(set).length) getDb().update(media).set(set).where(eq(media.id, id)).run();
}

/** Moves images to a folder (null is "Unsorted"), at the end of its custom order. */
export function moveMedia(ids: string[], folderId: string | null) {
  const db = getDb();
  db.transaction(() => {
    let last = db.select({ position: max(media.position) }).from(media)
      .where(folderId ? eq(media.folderId, folderId) : isNull(media.folderId)).get()?.position ?? 0;
    for (const id of ids) db.update(media).set({ folderId, position: (last += 1) }).where(eq(media.id, id)).run();
  });
}

export function reorderMedia(ids: string[]) {
  const db = getDb();
  db.transaction(() => ids.forEach((id, index) => db.update(media).set({ position: index + 1 }).where(eq(media.id, id)).run()));
}

/* Folders */

export function listFolders() {
  const db = getDb();
  const counts = new Map(db.select({ folderId: media.folderId, n: sql<number>`count(*)` }).from(media).groupBy(media.folderId).all().map((row) => [row.folderId, row.n]));
  return {
    folders: db.select().from(mediaFolders).orderBy(asc(mediaFolders.position), asc(mediaFolders.name)).all()
      .map((folder) => ({ id: folder.id, name: folder.name, count: counts.get(folder.id) ?? 0 })),
    unsorted: counts.get(null) ?? 0,
  };
}

export function getFolder(id: string) {
  return getDb().select().from(mediaFolders).where(eq(mediaFolders.id, id)).get();
}

export function findFolderByName(name: string) {
  return getDb().select().from(mediaFolders).where(sql`lower(${mediaFolders.name}) = lower(${name})`).get();
}

export function createFolder(name: string, userId: string) {
  const db = getDb();
  const last = db.select({ position: max(mediaFolders.position) }).from(mediaFolders).get()?.position ?? 0;
  const id = randomUUID();
  db.insert(mediaFolders).values({ id, name, position: last + 1, createdBy: userId }).run();
  return id;
}

export function renameFolder(id: string, name: string) {
  getDb().update(mediaFolders).set({ name }).where(eq(mediaFolders.id, id)).run();
}

/** Images in the folder move to "Unsorted"; they are never deleted with it. */
export function deleteFolder(id: string) {
  const db = getDb();
  db.transaction(() => {
    db.update(media).set({ folderId: null }).where(eq(media.folderId, id)).run();
    db.delete(mediaFolders).where(eq(mediaFolders.id, id)).run();
  });
}

export function reorderFolders(ids: string[]) {
  const db = getDb();
  db.transaction(() => ids.forEach((id, index) => db.update(mediaFolders).set({ position: index + 1 }).where(eq(mediaFolders.id, id)).run()));
}

/* Usage */

export type MediaUse = { label: string; href: string };

/** Where every image is used: post bodies (live and pending edits), covers and profile photos. */
export function mediaUsage() {
  const db = getDb();
  const byFile = new Map<string, MediaUse[]>();
  const byId = new Map<string, MediaUse[]>();
  const add = <K>(map: Map<K, MediaUse[]>, key: K, use: MediaUse) => {
    const list = map.get(key) ?? [];
    if (!list.some((item) => item.label === use.label)) list.push(use);
    map.set(key, list);
  };
  for (const post of db.select({ id: posts.id, title: posts.title, content: posts.contentJson, pending: posts.pendingJson, cover: posts.coverMediaId }).from(posts).all()) {
    const use = { label: post.title || "Untitled post", href: `/studio/posts/${post.id}` };
    const text = JSON.stringify(post.content) + JSON.stringify(post.pending ?? "");
    for (const match of text.matchAll(mediaInContent)) add(byFile, match[1], use);
    if (post.cover) add(byId, post.cover, { ...use, label: `${use.label} (cover)` });
    const pendingCover = (post.pending as { coverMediaId?: string | null } | null)?.coverMediaId;
    if (pendingCover) add(byId, pendingCover, { ...use, label: `${use.label} (cover)` });
  }
  for (const author of db.select({ avatar: authors.avatarMediaId, name: authors.displayName, userId: authors.userId }).from(authors).all()) {
    // Team members edit their photo on Profile; guest authors are edited on Authors.
    if (author.avatar) add(byId, author.avatar, { label: `Photo of ${author.name}`, href: author.userId ? "/studio/profile" : "/studio/authors" });
  }
  return (item: Pick<MediaItem, "id" | "fileName">) => [...(byId.get(item.id) ?? []), ...(byFile.get(item.fileName) ?? [])];
}

/** True when a post or profile still uses the file. */
export function mediaInUse(item: MediaItem) {
  return mediaUsage()(item).length > 0;
}

export async function deleteMedia(item: MediaItem) {
  getDb().delete(media).where(eq(media.id, item.id)).run();
  await rm(path.join(dataPaths.media, item.fileName), { force: true });
}

/** Everything the library screen needs, newest first. */
export function listLibrary() {
  const usage = mediaUsage();
  return getDb()
    .select({ item: media, uploaderName: user.name })
    .from(media)
    .leftJoin(user, eq(media.uploadedBy, user.id))
    .orderBy(desc(media.createdAt))
    .limit(5000)
    .all()
    .map(({ item, uploaderName }) => ({ item, uploaderName, usedIn: usage(item) }));
}

/** Maps a public URL path to a file on disk, or null for anything unexpected. */
export function resolveMediaPath(segments: string[]) {
  const fileName = segments.join("/");
  return fileNamePattern.test(fileName) ? path.join(dataPaths.media, fileName) : null;
}
