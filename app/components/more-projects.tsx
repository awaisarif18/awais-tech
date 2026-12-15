import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { projects } from "../content/projects";

// The next two projects in list order, wrapping round, so every case study links to two others.
export function MoreProjects({ slug }: { slug: string }) {
  const index = projects.findIndex((project) => project.slug === slug);
  const others = [1, 2].map((step) => projects[(index + step) % projects.length]);

  return (
    <section className="case-section more-projects" aria-labelledby="more-projects-title">
      <h2 id="more-projects-title">More projects</h2>
      <div className="more-projects-list">
        {others.map(({ slug, title, summary, proof }) => (
          <Link key={slug} href={`/projects/${slug}`} className="more-project">
            <h3>{title}</h3>
            <p>{summary}</p>
            <p className="more-project-proof">{proof}</p>
            <span className="more-project-cta">Read Case Study <ArrowRight size={16} aria-hidden="true" /></span>
          </Link>
        ))}
      </div>
    </section>
  );
}
