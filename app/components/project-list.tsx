import { projects } from "../content/projects";
import { ProjectCover, ProjectCoverLink } from "./project-cover";

// The alternating project spreads used on the homepage and on /projects.
export function ProjectList({ headingLevel = "h3" }: { headingLevel?: "h2" | "h3" }) {
  const Heading = headingLevel;

  return (
    <div className="project-list">
      {projects.map((project) => (
        <article key={project.slug} className="spread">
          <div className="spread-copy">
            <Heading>{project.title}</Heading>
            <div className="spread-notes">
              <p>{project.summary}</p>
              <p className="project-proof">{project.proof}</p>
              <p className="project-context">{project.context}</p>
            </div>
          </div>
          <ProjectCoverLink href={`/projects/${project.slug}`} title={project.title}>
            <ProjectCover kind={project.kind} />
          </ProjectCoverLink>
        </article>
      ))}
    </div>
  );
}
