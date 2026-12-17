import "server-only";
import { and, eq, inArray, isNull, lt, lte, or } from "drizzle-orm";
import { siteUrl } from "../../content/seo";
import { getDb } from "../db";
import { posts } from "../db/schema";
import { canPingIndexNow, pingIndexNow } from "./indexnow";

/** Tells IndexNow about the given live posts and records the ping. */
export async function announcePosts(items: { id: string; slug: string }[]) {
  if (!items.length || !canPingIndexNow()) return false;
  const ok = await pingIndexNow([...items.map((post) => `${siteUrl}/blog/${post.slug}`), `${siteUrl}/blog`]);
  if (ok) getDb().update(posts).set({ indexnowPingedAt: new Date() }).where(inArray(posts.id, items.map((post) => post.id))).run();
  return ok;
}

/** Live posts search engines haven't heard about since they went live, such as scheduled posts whose time came. */
export async function announceDuePosts() {
  if (!canPingIndexNow()) return;
  const now = new Date();
  const due = getDb()
    .select({ id: posts.id, slug: posts.slug })
    .from(posts)
    .where(and(
      eq(posts.status, "published"),
      lte(posts.publishedAt, now),
      or(isNull(posts.indexnowPingedAt), lt(posts.indexnowPingedAt, posts.publishedAt)),
    ))
    .limit(100)
    .all();
  if (due.length) await announcePosts(due);
}

const globalForAnnounce = globalThis as unknown as { announceTimer?: ReturnType<typeof setInterval> };

/** Checks once a minute. Started from instrumentation.ts when the production server boots. */
export function startScheduledAnnouncements() {
  if (globalForAnnounce.announceTimer || !canPingIndexNow()) return;
  const run = () => void announceDuePosts().catch((error) => console.error("IndexNow check failed", error));
  globalForAnnounce.announceTimer = setInterval(run, 60_000);
  globalForAnnounce.announceTimer.unref();
  setTimeout(run, 15_000).unref();
}
