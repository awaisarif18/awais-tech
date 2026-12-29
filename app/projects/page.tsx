import type { Metadata } from "next";
import Link from "next/link";
import { JsonLd } from "../components/json-ld";
import night from "../components/night/night.module.css";
import { SunriseEnd } from "../components/night/sunrise-end";
import { Footer } from "../components/site";
import { pictures } from "../content/pictures";
import { projects } from "../content/projects";
import { homeImage, personId, services, siteName, siteUrl } from "../content/seo";
import { ProjectTrail } from "./project-trail";
import styles from "./project-trail.module.css";

const title = "Projects";
const description = "Case studies of AI tools I’ve built: survey analysis, clinic automation, safe database changes, a cited RAG chatbot, coding agents and an MT5 trade copier.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/projects" },
  openGraph: { type: "website", title: `${title} | ${siteName}`, description, url: "/projects", siteName, images: [{ url: homeImage, alt: "Awais Arif looking out over mountains at sunset" }] },
  twitter: { card: "summary_large_image" },
};

const schema = {
  "@context": "https://schema.org",
  "@type": "CollectionPage",
  "@id": `${siteUrl}/projects#page`,
  url: `${siteUrl}/projects`,
  name: `${title} | ${siteName}`,
  description,
  author: { "@id": personId },
  mainEntity: {
    "@type": "ItemList",
    itemListElement: projects.map(({ slug, title }, index) => ({
      "@type": "ListItem",
      position: index + 1,
      url: `${siteUrl}/projects/${slug}`,
      name: title,
    })),
  },
};

export default function ProjectsPage() {
  return (
    <>
      <JsonLd data={schema} />
      <main id="main" className={night.page}>
        <ProjectTrail projects={projects.map(({ slug, kind, title, summary, proof, context }) => ({ slug, kind, title, summary, proof, context, picture: pictures[kind] }))}>
          <h1 id="projects-title">Projects</h1>
          <p className={night.lede}>Case studies of tools I’ve built, with the tests and numbers behind them. Each one shows what I measured and where it still falls short.</p>
        </ProjectTrail>
        <section className={styles.services} aria-labelledby="services-title">
          <div className={night.wrap}>
            <h2 id="services-title">I can build one of these for you</h2>
            <ul>
              {services.map(({ id, name, summary, proof, link }) => (
                <li key={id}><Link href={link?.href ?? "/#services"}><strong>{name}</strong> <span>{summary} <em>{proof}</em></span></Link></li>
              ))}
            </ul>
          </div>
        </section>
        <SunriseEnd title="Have a Project Like These?" text="Bring one workflow and an example you deal with today. We’ll map where the time goes and what a useful first version could handle." />
      </main>
      <Footer />
    </>
  );
}
