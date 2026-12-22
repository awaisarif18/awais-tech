import type { Metadata } from "next";
import "@fontsource/barlow-semi-condensed/latin-600.css";
import "@fontsource-variable/atkinson-hyperlegible-next/wght.css";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PagePosts } from "../../components/blog-links";
import { CaseArrival } from "../../components/case-arrival";
import { ClinicDemo } from "../../components/clinic-demo";
import { LinkPreview } from "../../components/aceternity/link-preview";
import { NoiseBackground } from "../../components/aceternity/noise-background";
import { Terminal } from "../../components/aceternity/terminal";
import { JsonLd } from "../../components/json-ld";
import { MoreProjects } from "../../components/more-projects";
import { covers, ProjectCover } from "../../components/project-cover";
import { ProjectStack } from "../../components/project-stack";
import { BookingLink } from "../../components/booking-link";
import { Footer } from "../../components/site";
import { SurveyDemo } from "../../components/survey-demo";
import { projects, surveyLiveAppUrl, type CaseText, type ProjectKind } from "../../content/projects";
import { personId, siteName, siteUrl } from "../../content/seo";

type CasePageProps = { params: Promise<{ slug: string }> };

/** Prebuilt, then refreshed on visits every 5 minutes at most, so scheduled posts appear. */
export const revalidate = 300;

export function generateStaticParams() {
  return projects.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: CasePageProps): Promise<Metadata> {
  const { slug } = await params;
  const project = projects.find((entry) => entry.slug === slug);
  if (!project) return {};

  const { title, description } = project.search;
  const url = `/projects/${slug}`;
  const { src, alt } = covers[project.kind];

  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { type: "article", title, description, url, siteName, images: [{ url: src, alt: alt || project.title }] },
    twitter: { card: "summary_large_image" },
  };
}

export default async function CaseStudy({ params }: CasePageProps) {
  const { slug } = await params;
  const project = projects.find((entry) => entry.slug === slug);
  if (!project) notFound();
  const url = `${siteUrl}/projects/${project.slug}`;

  return (
    <>
      <JsonLd data={{
        "@context": "https://schema.org",
        "@type": "Article",
        "@id": `${url}#case-study`,
        url,
        mainEntityOfPage: url,
        headline: project.title,
        description: project.search.description,
        image: `${siteUrl}${covers[project.kind].src}`,
        author: { "@type": "Person", "@id": personId, name: siteName, url: `${siteUrl}/` },
      }} />
      <main className="case-shell" id="main">
        <div className="case-topbar">
          <Link href="/projects"><ArrowLeft size={17} aria-hidden="true" /> All Projects</Link>
        </div>
        <CaseArrival>
          <header className="case-header">
            <h1>{project.title}</h1>
            <p>{project.premise}</p>
            {project.status && <p className="case-status">{project.status}</p>}
            {(project.actions.length > 0 || project.service) && (
              <div className="case-actions">
                {project.kind === "clinic" && (
                  <a href="#clinic-demo" className="action action--primary">Run the Walkthrough</a>
                )}
                {project.kind === "survey" && (
                  <a href="#survey-demo" className="action action--primary"><NoiseBackground primary />Try the Walkthrough</a>
                )}
                {project.actions.map(({ label, href }) => {
                  const primary = label === "Open Live App" && project.kind !== "survey";
                  return (
                    <LinkPreview key={href} url={href} title={label} screenshot className={`action${primary ? " action--primary" : ""}`}>
                      <NoiseBackground primary={primary} />{label}
                    </LinkPreview>
                  );
                })}
                {project.service && <Link href={project.service.href} className="action">{project.service.label}</Link>}
              </div>
            )}
          </header>
          <figure className="case-figure">
            <ProjectCover kind={project.kind} placement="caseStudy" />
            <figcaption>{project.caption}</figcaption>
          </figure>
          {project.kind === "clinic" && <ClinicDemo />}
          {project.kind === "survey" && <SurveyDemo liveUrl={surveyLiveAppUrl} />}
          {project.videoUrl && (
            <section className="case-section">
              <h2>Zapier walkthrough video</h2>
              <div className="case-prose">
                <a className="action" href={project.videoUrl}>Watch the Zapier walkthrough</a>
              </div>
            </section>
          )}
          <ProjectStack kind={project.kind} />
          <CaseEvidence kind={project.kind} />
          {project.sections.map((section) => (
            <section className="case-section" key={section.title}>
              <h2>{section.title}</h2>
              <div className="case-prose">
                {section.body.map(({ heading, text }, index) => (
                  <div key={heading ?? index}>
                    {heading && <h3>{heading}</h3>}
                    <CaseParagraphText text={text} />
                  </div>
                ))}
              </div>
            </section>
          ))}
          <PagePosts page={`/projects/${project.slug}`} />
          <MoreProjects slug={project.slug} />
          <section className="case-section case-discovery">
            <h2>{project.booking.title}</h2>
            <div className="case-prose">
              <p>{project.booking.description}</p>
              <BookingLink />
            </div>
          </section>
        </CaseArrival>
      </main>
      <Footer />
    </>
  );
}

function CaseParagraphText({ text }: { text: CaseText }) {
  if (typeof text === "string") return <p>{text}</p>;

  return (
    <p>
      {text.map((part, index) => typeof part === "string" ? part : (
        <strong key={index} className={part.tone === "result" ? "case-result" : "case-emphasis"}>{part.strong}</strong>
      ))}
    </p>
  );
}

function CaseEvidence({ kind }: { kind: ProjectKind }) {
  if (kind === "build") {
    return (
      <aside className="case-evidence" aria-label="Invoice reviewer demo">
        <p className="evidence-label">Invoice reviewer demo</p>
        <h2><strong className="case-result">$200 discrepancy</strong> flagged</h2>
        <p>Invoice and PO: $12 per unit. Contract: $10 per unit. Quantity: 100 units.</p>
        <Terminal entries={[
          { command: "podman ps --format '{{.Names}}'", output: ["opencode-build"] },
          { command: "cat ./build-report.txt", output: ["Invoice and purchase order  $12 per unit", "Contract                    $10 per unit", "Flagged                     $200 across 100 units"] },
        ]} />
      </aside>
    );
  }

  return null;
}
