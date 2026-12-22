import { projects } from "./projects";
import { services } from "./seo";

/** Service pages and case studies that can show related blog posts. Writers pick from these in the editor. */
export const postPages = [
  ...services.flatMap(({ name, link }) => (link ? [{ path: link.href, label: name, group: "Services" as const }] : [])),
  ...projects.map(({ slug, title }) => ({ path: `/projects/${slug}`, label: title, group: "Case studies" as const })),
];

/** Keeps known pages only, without duplicates. */
export function cleanPostPages(value: unknown): string[] {
  const chosen = Array.isArray(value) ? value : [];
  return postPages.map(({ path }) => path).filter((path) => chosen.includes(path));
}

/** Articles written as pages in the codebase, listed alongside studio posts. */
export const staticArticles = [
  {
    slug: "/forward-deployed-engineer",
    title: "What Is a Forward Deployed Engineer?",
    excerpt: "A forward deployed engineer builds software inside a customer’s team. What the role involves, how it differs from similar jobs, and real examples.",
    publishedAt: new Date("2026-12-15T09:00:00Z"),
    minutes: 6,
  },
];
