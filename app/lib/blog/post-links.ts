import "server-only";
import { staticArticles } from "../../content/post-pages";
import { listPostsFor } from "./posts";

export type PostLink = { href: string; title: string; excerpt: string; date: Date; minutes: number };

/**
 * Posts for the prebuilt pages. The build has no database, so pages are built without posts,
 * then the server fills them in: at startup, when a post changes, and every few minutes.
 */
function livePosts(options: { page?: string; limit: number }): PostLink[] {
  if (process.env.NEXT_PHASE === "phase-production-build") return [];
  return listPostsFor(options).map((post) => ({
    href: `/blog/${post.slug}`,
    title: post.title,
    excerpt: post.excerpt || post.seoDescription,
    date: post.publishedAt ?? post.updatedAt,
    minutes: Math.max(1, Math.round(post.contentText.split(/\s+/).filter(Boolean).length / 225)),
  }));
}

/** Newest articles for the homepage, including the ones written in the codebase. */
export function latestPosts(limit = 3): PostLink[] {
  const articles = staticArticles.map(({ slug, title, excerpt, publishedAt, minutes }) => ({ href: slug, title, excerpt, date: publishedAt, minutes }));
  return [...livePosts({ limit }), ...articles].sort((a, b) => b.date.getTime() - a.date.getTime()).slice(0, limit);
}

/** Posts whose writer chose to show them on this service page or case study. */
export const postsForPage = (page: string) => livePosts({ page, limit: 3 });
