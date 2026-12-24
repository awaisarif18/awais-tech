import { sectionLinks } from "../content/profile";
import { projects } from "../content/projects";
import { services } from "../content/seo";
import { BarfiVisit } from "./barfi/barfi-visit";
import { BrandLogo } from "./brand-logo";
import { HorizonNav } from "./nav/horizon-nav";
import type { Place } from "./nav/horizons";

/** What travels along the menu on each page, and what Barfi wears. The rest get the lantern (the blog) or the moon. */
const places: Record<string, Place> = {
  "/projects": "lamp",
  "/forward-deployed-engineer": "lantern",
  ...Object.fromEntries(services.flatMap(({ link }) => (link ? [[link.href, "sun"]] : []))),
  "/zapier-automation": "sun",
  ...Object.fromEntries(projects.map(({ slug, kind }) => [`/projects/${slug}`, kind])),
};

export function Navigation() {
  return <HorizonNav home={<BrandLogo className="nav-logo" />} links={sectionLinks} places={places} />;
}

/** The markhor who leans in with an invitation to book a call. */
export function Visitor() {
  return <BarfiVisit places={places} />;
}
