import { projects } from "../content/projects";
import { homeDescription, role, services, siteName, siteUrl } from "../content/seo";

export const dynamic = "force-static";

export function GET() {
  const content = [
    `# ${siteName}`,
    "",
    `> ${role}. ${homeDescription}`,
    "",
    "## Articles",
    "",
    `- [What Is a Forward Deployed Engineer?](${siteUrl}/forward-deployed-engineer): What the role involves, how it differs from similar jobs, and examples from my projects.`,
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
