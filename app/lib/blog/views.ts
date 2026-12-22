import "server-only";
import { and, eq, lte, sql } from "drizzle-orm";
import { getDb } from "../db";
import { posts, postViews } from "../db/schema";

export type ViewCounts = { week: number; month: number; total: number };

/** Days are UTC. `ago` 0 is today. */
const dayKey = (ago = 0) => new Date(Date.now() - ago * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

/** Adds one to today's count of a live post. Unknown addresses are ignored. */
export function recordView(slug: string) {
  const db = getDb();
  const post = db.select({ id: posts.id }).from(posts).where(and(eq(posts.slug, slug), eq(posts.status, "published"), lte(posts.publishedAt, new Date()))).get();
  if (!post) return false;
  db.insert(postViews).values({ postId: post.id, day: dayKey(), views: 1 })
    .onConflictDoUpdate({ target: [postViews.postId, postViews.day], set: { views: sql`${postViews.views} + 1` } }).run();
  return true;
}

/** Views per post in the last 7 and 30 days, counting today, and in total. Posts without views are left out. */
export function viewCounts() {
  const since = (days: number) => sql<number>`sum(case when ${postViews.day} >= ${dayKey(days - 1)} then ${postViews.views} else 0 end)`;
  const rows = getDb().select({ postId: postViews.postId, week: since(7), month: since(30), total: sql<number>`sum(${postViews.views})` }).from(postViews).groupBy(postViews.postId).all();
  return new Map<string, ViewCounts>(rows.map(({ postId, ...counts }) => [postId, counts]));
}
