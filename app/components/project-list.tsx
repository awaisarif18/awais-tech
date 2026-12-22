import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { projects } from "../content/projects";
import { ProjectCover } from "./project-cover";

// The alternating project spreads used on the homepage and on /projects.
export function ProjectList({ headingLevel = "h3" }: { headingLevel?: "h2" | "h3" }) {
  const Heading = headingLevel;

  return (
    <div className="project-list">
      {projects.map((project) => (
        <article key={project.slug} className="spread">
          <div className="spread-copy">
            <Heading><Link className="spread-title" href={`/projects/${project.slug}`}>{project.title}</Link></Heading>
            <div className="spread-notes">
              <p>{project.summary}</p>
              <p className="project-proof">{project.proof}</p>
              <p className="project-context">{project.context}</p>
            </div>
          </div>
          {/* The title is the link for keyboards and screen readers, so they meet each project once. */}
          <Link className="cover-link" href={`/projects/${project.slug}`} tabIndex={-1} aria-hidden="true">
            <ProjectCover kind={project.kind} />
            <span className="cover-affordance">Read Case Study <ArrowRight size={20} strokeWidth={1.8} /></span>
          </Link>
        </article>
      ))}
    </div>
  );
}
