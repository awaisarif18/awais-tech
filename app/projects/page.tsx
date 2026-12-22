import type { Metadata } from "next";
import { JsonLd } from "../components/json-ld";
import { ProjectList } from "../components/project-list";
import { ServicesList } from "../components/services-list";
import { BookingLink } from "../components/booking-link";
import { Footer } from "../components/site";
import { projects } from "../content/projects";
import { homeImage, personId, siteName, siteUrl } from "../content/seo";

const title = "Projects";
const description = "Case studies of AI tools and software I’ve built: survey analysis, a cited RAG chatbot, clinic automation, AI coding agents and an MT5 trade copier.";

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
      <main id="main">
        <section className="section-shell work projects-page" aria-labelledby="projects-title">
          <h1 id="projects-title" className="section-title">Projects</h1>
          <p className="projects-intro">Case studies of tools I’ve built, with the tests and numbers behind them. Each one shows what I measured and where it still falls short.</p>
          <ProjectList />
        </section>
        <section className="section-shell services" aria-labelledby="projects-services-title">
          <h2 id="projects-services-title" className="section-title">Services</h2>
          <ServicesList />
        </section>
        <section className="section-shell discovery" aria-labelledby="projects-contact-title">
          <div>
            <h2 id="projects-contact-title" className="section-title">Have a Project Like These?</h2>
            <p>Bring one workflow and an example you deal with today. We’ll map where the time goes and what a useful first version could handle.</p>
          </div>
          <div className="discovery-action">
            <BookingLink />
            <p>Choose a time for a Google Meet call.</p>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
