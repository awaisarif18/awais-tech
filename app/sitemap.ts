import type { MetadataRoute } from "next";
import { projects } from "./content/projects";
import { services, siteUrl } from "./content/seo";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: `${siteUrl}/` },
    { url: `${siteUrl}/projects` },
    { url: `${siteUrl}/forward-deployed-engineer` },
    ...services.flatMap(({ link }) => link && !link.href.startsWith("/projects/") ? [{ url: `${siteUrl}${link.href}` }] : []),
    ...projects.map(({ slug }) => ({ url: `${siteUrl}/projects/${slug}` })),
  ];
}
