import type { Metadata } from "next";
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { pictures, sharePicture } from "../../content/pictures";
import { appointmentUrl } from "../../content/profile";
import type { ProjectKind } from "../../content/projects";
import { personId, siteName, siteUrl } from "../../content/seo";
import { PagePosts } from "../blog-links";
import { JsonLd } from "../json-ld";
import { ridgePaths } from "../night/mountains";
import night from "../night/night.module.css";
import { Ridges } from "../night/ridges";
import { SunriseEnd } from "../night/sunrise-end";
import { Footer } from "../site";
import styles from "./service.module.css";

type Item = { heading: string; text: ReactNode };
type Section = { title: string; intro?: ReactNode; body: Item[] };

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
  where: Section;
  how: Section;
  proof: { title: string; intro: ReactNode; items: ReactNode[]; link: string };
  questions: Item[];
  cta: { title: string; text: string };
};

export function serviceMetadata({ path, title, description, cover }: ServiceContent): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { type: "website", title, description, url: path, siteName, images: [{ url: sharePicture(cover), alt: pictures[cover].alt }] },
    twitter: { card: "summary_large_image" },
  };
}

/** Snow in the morning, behind the first screen */
const snow = ridgePaths([
  { seed: 3, frequency: 2.1, base: 640, height: 520, fill: "#c3d8e3" },
  { seed: 12, frequency: 2.4, base: 790, height: 480, fill: "#a5c3d2" },
  { seed: 27, frequency: 1.9, base: 930, height: 440, fill: "#dfeaee" },
  { seed: 6, frequency: 1.6, base: 1110, height: 330, fill: "#edf3f4" },
], 130);

/** The first screen of a service page: what it is on the left, and a small demo of it on the right. */
export function ServiceHero({ heading, children, caseStudy, demo }: { heading: string; children: ReactNode; caseStudy: { href: string; label: string }; demo: ReactNode }) {
  return (
    <header className={styles.hero}>
      <Ridges paths={snow} />
      <div className={night.wrap}>
        <div className={styles.intro}>
          <h1>{heading}</h1>
          {children}
          <div className={night.links}>
            <a className={night.button} href={appointmentUrl}>Book a Discovery Call</a>
            <Link href={caseStudy.href}>{caseStudy.label}</Link>
          </div>
        </div>
        {demo}
      </div>
    </header>
  );
}

/** `demo` stands in the first screen, `evidence` beside the proof, and `children` is a longer walkthrough. */
export function ServicePage({ content, demo, evidence, children }: { content: ServiceContent; demo: ReactNode; evidence?: ReactNode; children?: ReactNode }) {
  const { path, description, name, serviceType, heading, lede, caseStudy, where, how, proof, questions, cta } = content;
  const list = <ul>{proof.items.map((item, index) => <li key={index}>{item}</li>)}</ul>;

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
      <main id="main" className={night.page} data-hour="day">
        <ServiceHero heading={heading} caseStudy={caseStudy} demo={demo}><p className={night.lede}>{lede}</p></ServiceHero>
        <section className={`${night.wrap} ${styles.where}`} aria-labelledby="where-title">
          <h2 id="where-title">{where.title}</h2>
          {where.intro && <p>{where.intro}</p>}
          <ul>
            {where.body.map(({ heading, text }) => <li key={heading}><h3>{heading}</h3><p>{text}</p></li>)}
          </ul>
        </section>
        <section className={styles.proof} aria-labelledby="proof-title">
          <div className={night.wrap}>
            <div>
              <h2 id="proof-title">{proof.title}</h2>
              <p>{proof.intro}</p>
              {evidence && <div style={{ marginBlockStart: "1.8rem" }}>{list}</div>}
              <Link className={night.link} href={caseStudy.href}>{proof.link}</Link>
            </div>
            {evidence ?? list}
          </div>
        </section>
        <section className={`${night.wrap} ${styles.how}`} aria-labelledby="how-title">
          <h2 id="how-title">{how.title}</h2>
          <ol style={{ "--steps": how.body.length } as CSSProperties}>
            {how.body.map(({ heading, text }, index) => (
              <li key={heading} style={{ "--i": index } as CSSProperties}>
                {index < how.body.length - 1 && <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M0 100C42 96 58 6 100 0" /></svg>}
                <h3>{heading}</h3>
                <p>{text}</p>
              </li>
            ))}
          </ol>
        </section>
        {children && <div className={`${night.wrap} ${styles.walkthrough}`}>{children}</div>}
        <section className={`${night.wrap} ${styles.questions}`} aria-labelledby="questions-title">
          <h2 id="questions-title">Common questions</h2>
          <dl>
            {questions.map(({ heading, text }) => <div key={heading}><dt>{heading}</dt><dd>{text}</dd></div>)}
          </dl>
        </section>
        <PagePosts page={path} />
        <SunriseEnd title={cta.title} text={cta.text} />
      </main>
      <Footer />
    </>
  );
}
