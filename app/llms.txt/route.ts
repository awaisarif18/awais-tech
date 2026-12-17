import { connection } from "next/server";
import { projects } from "../content/projects";
import { homeDescription, role, services, siteName, siteUrl } from "../content/seo";
import { bylineText, loadAuthors } from "../lib/blog/authors";
import { listPublishedPosts } from "../lib/blog/posts";

export async function GET() {
  await connection();
  const posts = listPublishedPosts({ limit: 100 }).filter((post) => !post.noindex);
  const authors = loadAuthors();
  const content = [
    `# ${siteName}`,
    "",
    `> ${role}. ${homeDescription}`,
    "",
    "## Articles",
    "",
    `- [What Is a Forward Deployed Engineer?](${siteUrl}/forward-deployed-engineer): What the role involves, how it differs from similar jobs, and examples from my projects.`,
    ...posts.map((post) => {
      const credited = authors.credited(post.authorIds);
      const byOwnerOnly = credited.length === 1 && credited[0].isOwner;
      return `- [${post.title}](${siteUrl}/blog/${post.slug}): ${post.seoDescription || post.excerpt}${byOwnerOnly ? "" : ` (by ${bylineText(credited)})`}`;
    }),
    `- [All posts](${siteUrl}/blog)`,
    "",
    "## Services",
    "",
    ...services.map(({ id, name, description, link }) => `- [${name}](${siteUrl}${link?.href ?? `/#${id}`}): ${description}`),
    "",
    `## [Case Studies](${siteUrl}/projects)`,
    "",
    ...projects.map(({ slug, title, search }) => `- [${title}](${siteUrl}/projects/${slug}): ${search.description}`),
    "",
  ].join("\n");

  return new Response(content, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
