import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { projects } from "./content/projects";
import { services, siteUrl } from "./content/seo";
import { authorPath, loadAuthors } from "./lib/blog/authors";
import { minPostsForIndexedTag, tagPath } from "./lib/blog/list-pages";
import { listPublishedPosts, listTagsInUse } from "./lib/blog/posts";

/** When the hand-written pages last changed. Update it when you edit them. */
const pagesUpdated = new Date("2026-12-15T12:00:00Z");

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection();
  const posts = listPublishedPosts().filter((post) => !post.noindex);
  const latestPost = posts.reduce((latest, post) => (post.updatedAt > latest ? post.updatedAt : latest), pagesUpdated);
  const page = (path: string, lastModified = pagesUpdated) => ({ url: `${siteUrl}${path}`, lastModified });

  return [
    page("/"),
    page("/projects"),
    page("/blog", latestPost),
    page("/forward-deployed-engineer"),
    page("/privacy", new Date("2026-12-24T12:00:00Z")),
    ...services.flatMap(({ link }) => (link && !link.href.startsWith("/projects/") ? [page(link.href)] : [])),
    ...projects.map(({ slug }) => page(`/projects/${slug}`)),
    ...posts.map((post) => page(`/blog/${post.slug}`, post.updatedAt)),
    ...authorPages(posts),
    ...listTagsInUse().filter((tag) => tag.indexable >= minPostsForIndexedTag).map((tag) => page(tagPath(tag.slug), tag.updatedAt)),
  ];
}

/** Author pages for everyone credited on an indexable post, dated by their newest post. */
function authorPages(posts: { authorIds: string[]; updatedAt: Date }[]) {
  const authors = loadAuthors();
  const latest = new Map<string, Date>();
  for (const post of posts) {
    for (const author of authors.credited(post.authorIds)) {
      const path = authorPath(author);
      const current = latest.get(path);
      if (!current || post.updatedAt > current) latest.set(path, post.updatedAt);
    }
  }
  return [...latest].map(([path, lastModified]) => ({ url: `${siteUrl}${path}`, lastModified }));
}
