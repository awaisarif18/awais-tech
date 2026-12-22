import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowDown, ArrowRight } from "lucide-react";
import { CardContainer } from "./components/aceternity/3d-card";
import { Cover } from "./components/aceternity/cover";
import { Timeline } from "./components/aceternity/timeline";
import { ExperienceTimeline } from "./components/experience-timeline";
import { FAQ } from "./components/faq";
import { HeroPhoto } from "./components/hero-photo";
import { JsonLd } from "./components/json-ld";
import { ProjectList } from "./components/project-list";
import { ServicesList } from "./components/services-list";
import { BookingLink, Footer } from "./components/site";
import { LatestPosts } from "./components/blog-links";
import { FlippingStage } from "./components/text-motion";
import { socialLinks } from "./content/profile";
import { homeDescription, homeImage, homeTitle, personId, role, services, siteName, siteUrl } from "./content/seo";

/** Prebuilt, then refreshed on visits every 5 minutes at most, so scheduled posts appear. */
export const revalidate = 300;

export const metadata: Metadata = {
  alternates: { canonical: `${siteUrl}/` },
  openGraph: {
    type: "website",
    url: `${siteUrl}/`,
    siteName,
    title: homeTitle,
    description: homeDescription,
    images: [{ url: homeImage, alt: "Awais Arif looking out over mountains at sunset" }],
  },
  twitter: { card: "summary_large_image" },
};

const homeSchema = {
  "@context": "https://schema.org",
  "@graph": [
    { "@type": "WebSite", "@id": `${siteUrl}/#website`, url: `${siteUrl}/`, name: siteName, publisher: { "@id": personId } },
    {
      "@type": "Person",
      "@id": personId,
      name: siteName,
      jobTitle: role,
      url: `${siteUrl}/`,
      image: `${siteUrl}/images/field-portrait.webp`,
      address: { "@type": "PostalAddress", addressLocality: "Lahore", addressCountry: "PK" },
      description: homeDescription,
      sameAs: socialLinks.filter(({ href }) => href.startsWith("https://")).map(({ href }) => href),
    },
    ...services.map(({ id, name, description, link }) => ({
      "@type": "Service",
      "@id": `${siteUrl}/#${id}`,
      url: `${siteUrl}${link?.href ?? `/#${id}`}`,
      name,
      description,
      provider: { "@id": personId },
    })),
  ],
};

export default function Home() {
  return (
    <>
      <JsonLd data={homeSchema} />
      <main id="main">
        <header className="hero">
          <div className="hero-stage">
            <HeroPhoto />
            <h1 className="hero-name">
              <span>Awais</span>{" "}<span>Arif</span>
            </h1>
          </div>
          <div className="hero-intro">
            <p className="hero-role">{role}</p>
            <p className="hero-description">I work alongside your team to build the AI tools and automations it needs, and I test them on your real work before you rely on them.</p>
            <a className="hero-projects-link" href="#projects">
              View Projects <ArrowDown size={17} aria-hidden="true" />
            </a>
          </div>
        </header>

        <ExperienceTimeline />

        <section className="section-shell work" id="projects" aria-labelledby="work-title">
          <h2 id="work-title" className="section-title">Selected Projects</h2>
          <ProjectList />
          <Link className="service-link all-projects-link" href="/projects">All projects <ArrowRight size={16} aria-hidden="true" /></Link>
        </section>

        <section className="section-shell services" id="services" aria-labelledby="services-title">
          <h2 id="services-title" className="section-title">Services</h2>
          <ServicesList anchors />
        </section>

        <section className="section-shell approach" aria-labelledby="approach-title">
          <div className="approach-copy">
            <h2 id="approach-title" className="section-title">How I Work</h2>
            <p>I work with the people who do the job today. They help me spot the exceptions and check the first version against their own work.</p>
            <p className="approach-bio">I studied computer science at COMSATS. Outside engineering, I take my camera into the mountains.</p>
            <p className="approach-bio">I’m based in Lahore, Pakistan. I take on remote freelance projects and I’m open to full-time roles.</p>
            <CardContainer className="approach-photo">
              <Image
                src="/images/field-portrait.webp"
                alt="Awais Arif in a dark jacket and cap with mountains behind him"
                fill
                sizes="(min-width: 861px) 39vw, calc(100vw - max(48px, 9.72vw))"
              />
            </CardContainer>
          </div>
          <Timeline className="approach-timeline">
            <li className="approach-step">
              <span className="timeline-marker" aria-hidden="true" />
              <h3>Start With a Real Example</h3>
              <p>Walk through a survey response, a document question, or a record your team reviews.</p>
            </li>
            <li className="approach-step">
              <span className="timeline-marker" aria-hidden="true" />
              <h3>Agree on a <Cover>Good Result</Cover></h3>
              <p>Pick examples to test and decide which cases still need someone’s judgment.</p>
            </li>
            <li className="approach-step">
              <span className="timeline-marker" aria-hidden="true" />
              <h3><span className="visually-hidden">Prototype, Pilot, Release</span><FlippingStage /></h3>
              <p>Build one useful part and test it on your examples. Pilot it with the people who do the work, then release it into the full workflow.</p>
            </li>
          </Timeline>
        </section>

        <LatestPosts />

        <FAQ />

        <section className="section-shell discovery" id="contact" aria-labelledby="discovery-title">
          <div>
            <h2 id="discovery-title" className="section-title">What Does Your Team<br className="desktop-break" /> Still Do by Hand?</h2>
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
