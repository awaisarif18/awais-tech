import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { projects } from "./content/projects";
import { services, siteUrl } from "./content/seo";
import { listPublishedPosts } from "./lib/blog/posts";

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
    ...services.flatMap(({ link }) => (link && !link.href.startsWith("/projects/") ? [page(link.href)] : [])),
    ...projects.map(({ slug }) => page(`/projects/${slug}`)),
    ...posts.map((post) => page(`/blog/${post.slug}`, post.updatedAt)),
  ];
}
