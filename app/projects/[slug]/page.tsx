import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PagePosts } from "../../components/blog-links";
import { CaseHero, CaseStory, CaseTools, NextProject } from "../../components/case/case-story";
import { JsonLd } from "../../components/json-ld";
import night from "../../components/night/night.module.css";
import { SunriseEnd } from "../../components/night/sunrise-end";
import { Footer } from "../../components/site";
import { pictures, sharePicture } from "../../content/pictures";
import { projects } from "../../content/projects";
import { personId, siteName, siteUrl } from "../../content/seo";

type CasePageProps = { params: Promise<{ slug: string }> };

/** Prebuilt, then refreshed on visits every 5 minutes at most, so scheduled posts appear. */
export const revalidate = 300;

/** Other addresses get the "page not found" page right away. Otherwise each one that a bot makes up is built and kept in memory. */
export const dynamicParams = false;

export function generateStaticParams() {
  return projects.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: CasePageProps): Promise<Metadata> {
  const { slug } = await params;
  const project = projects.find((entry) => entry.slug === slug);
  if (!project) return {};

  const { title, description } = project.search;
  const url = `/projects/${slug}`;

  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { type: "article", title, description, url, siteName, images: [{ url: sharePicture(project.kind), alt: pictures[project.kind].alt }] },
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
        image: `${siteUrl}${sharePicture(project.kind)}`,
        author: { "@type": "Person", "@id": personId, name: siteName, url: `${siteUrl}/` },
      }} />
      <main id="main" className={night.page} data-hour={project.kind}>
        <article>
          <CaseHero project={project} />
          <CaseStory project={project} />
          <CaseTools project={project} />
        </article>
        <PagePosts page={`/projects/${project.slug}`} />
        <NextProject slug={project.slug} />
        <SunriseEnd title={project.booking.title} text={project.booking.description} />
      </main>
      <Footer />
    </>
  );
}
