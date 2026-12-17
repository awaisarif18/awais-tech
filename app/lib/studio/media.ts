import "server-only";
import { randomUUID } from "node:crypto";
import { mkdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { desc, eq, like } from "drizzle-orm";
import sharp from "sharp";
import { dataPaths, getDb } from "../db";
import { media, posts, user } from "../db/schema";

sharp.concurrency(1);

export const maxUploadBytes = 10 * 1024 * 1024;
const maxEdge = 2400;
const fileNamePattern = /^\d{4}\/\d{2}\/[0-9a-f-]{36}\.webp$/;

export type MediaItem = typeof media.$inferSelect;

export function mediaUrl(item: Pick<MediaItem, "fileName">) {
  return `/media/${item.fileName}`;
}

/** Re-encodes any image to WebP, fixes rotation, strips metadata and caps the size. */
export async function saveUpload(input: Buffer, alt: string, userId: string): Promise<MediaItem> {
  const { data, info } = await sharp(input, { limitInputPixels: 60_000_000, failOn: "error" })
    .rotate()
    .resize({ width: maxEdge, height: maxEdge, fit: "inside", withoutEnlargement: true })
    .webp({ quality: 82 })
    .toBuffer({ resolveWithObject: true });

  const id = randomUUID();
  const now = new Date();
  const fileName = `${now.getUTCFullYear()}/${String(now.getUTCMonth() + 1).padStart(2, "0")}/${id}.webp`;
  const target = path.join(dataPaths.media, fileName);
  await mkdir(path.dirname(target), { recursive: true });
  await writeFile(target, data, { flag: "wx" });

  const row = { id, fileName, width: info.width, height: info.height, bytes: info.size, alt: alt.trim().slice(0, 300), uploadedBy: userId };
  getDb().insert(media).values(row).run();
  return getDb().select().from(media).where(eq(media.id, id)).get()!;
}

export function listMedia(limit = 200) {
  return getDb().select().from(media).orderBy(desc(media.createdAt)).limit(limit).all();
}

/** The media page also shows who uploaded each image. */
export function listMediaWithUploader(limit = 200) {
  return getDb().select({ item: media, uploader: user.name }).from(media).leftJoin(user, eq(media.uploadedBy, user.id))
    .orderBy(desc(media.createdAt)).limit(limit).all();
}

export function getMedia(id: string) {
  return getDb().select().from(media).where(eq(media.id, id)).get();
}

export function updateAlt(id: string, alt: string) {
  getDb().update(media).set({ alt: alt.trim().slice(0, 300) }).where(eq(media.id, id)).run();
}

/** True when a post's content or cover still uses the file. */
export function mediaInUse(item: MediaItem) {
  const db = getDb();
  return Boolean(
    db.select({ id: posts.id }).from(posts).where(eq(posts.coverMediaId, item.id)).get() ||
    db.select({ id: posts.id }).from(posts).where(like(posts.contentJson, `%${item.fileName}%`)).get(),
  );
}

export async function deleteMedia(item: MediaItem) {
  getDb().delete(media).where(eq(media.id, item.id)).run();
  await rm(path.join(dataPaths.media, item.fileName), { force: true });
}

/** Maps a public URL path to a file on disk, or null for anything unexpected. */
export function resolveMediaPath(segments: string[]) {
  const fileName = segments.join("/");
  return fileNamePattern.test(fileName) ? path.join(dataPaths.media, fileName) : null;
}
