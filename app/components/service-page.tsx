import type { Metadata } from "next";
import "@fontsource/barlow-semi-condensed/latin-600.css";
import "@fontsource-variable/atkinson-hyperlegible-next/wght.css";
import { ArrowLeft, ArrowRight } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import type { ProjectKind } from "../content/projects";
import { personId, siteName, siteUrl } from "../content/seo";
import { PagePosts } from "./blog-links";
import { JsonLd } from "./json-ld";
import { covers, ProjectCover } from "./project-cover";
import { BookingLink } from "./booking-link";
import { Footer } from "./site";

type Item = { heading?: string; text: ReactNode };
export type ServiceSection = { title: string; intro?: ReactNode; body: Item[] };

export type ServiceContent = {
  path: string;
  title: string;
  description: string;
  name: string;
  serviceType: string;
  heading: string;
  lede: ReactNode;
  caseStudy: { href: string; label: string };
  cover: ProjectKind;
  caption: string;
  sections: ServiceSection[];
  proof: { title: string; intro: ReactNode; items: ReactNode[]; link: string };
  questions: Item[];
  cta: { title: string; text: string };
};

export function serviceMetadata({ path, title, description, cover }: ServiceContent): Metadata {
  const { src, alt } = covers[cover];
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { type: "website", title, description, url: path, siteName, images: [{ url: src, alt: alt || title }] },
    twitter: { card: "summary_large_image" },
  };
}

export function ServicePage({ content, children }: { content: ServiceContent; children?: ReactNode }) {
  const { path, description, name, serviceType, heading, lede, caseStudy, cover, caption, sections, proof, questions, cta } = content;

  return (
    <>
      <JsonLd data={{
        "@context": "https://schema.org",
        "@type": "Service",
        "@id": `${siteUrl}${path}#service`,
        url: `${siteUrl}${path}`,
        name,
        description,
        serviceType,
        provider: { "@id": personId },
      }} />
      <main className="case-shell" id="main">
        <div className="case-topbar">
          <Link href="/"><ArrowLeft size={17} aria-hidden="true" /> Home</Link>
          <Link href={caseStudy.href}>{caseStudy.label} <ArrowRight size={17} aria-hidden="true" /></Link>
        </div>
        <header className="case-header">
          <h1>{heading}</h1>
          <p>{lede}</p>
          <div className="case-actions">
            <BookingLink />
            <Link href={caseStudy.href} className="action">See the Case Study</Link>
          </div>
        </header>
        <figure className="case-figure">
          <ProjectCover kind={cover} placement="caseStudy" />
          <figcaption>{caption}</figcaption>
        </figure>
        {sections.map((section) => <Section key={section.title} section={section} />)}
        <section className="case-section" aria-labelledby="service-proof-title">
          <h2 id="service-proof-title">{proof.title}</h2>
          <div className="case-prose">
            <p>{proof.intro}</p>
            <ul className="proof-list">
              {proof.items.map((item, index) => <li key={index}>{item}</li>)}
            </ul>
            <p><Link href={caseStudy.href}>{proof.link}</Link></p>
          </div>
        </section>
        {children}
        <Section section={{ title: "Common questions", body: questions }} />
        <PagePosts page={path} />
        <section className="case-section case-discovery">
          <h2>{cta.title}</h2>
          <div className="case-prose">
            <p>{cta.text}</p>
            <BookingLink />
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}

function Section({ section }: { section: ServiceSection }) {
  return (
    <section className="case-section">
      <h2>{section.title}</h2>
      <div className="case-prose">
        {section.intro && <p>{section.intro}</p>}
        {section.body.map(({ heading, text }, index) => (
          <div key={heading ?? index}>
            {heading && <h3>{heading}</h3>}
            <p>{text}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
