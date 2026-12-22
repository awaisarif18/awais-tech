import Link from "next/link";
import type { ReactNode } from "react";
import { projects } from "../../content/projects";
import styles from "./home.module.css";

type Props = {
  slug: string;
  /** Left out where the scene shows the result in its own way. */
  result?: boolean;
  /** Extra lines between the text and the link. */
  children?: ReactNode;
  /** Extra links beside "Read Case Study". */
  links?: ReactNode;
};

/** A project's words, from app/content/projects.ts, with one link to its case study. */
export function ProjectCopy({ slug, result = true, children, links }: Props) {
  const project = projects.find((item) => item.slug === slug);
  if (!project) throw new Error(`No project called ${slug}`);
  return (
    <div className={styles.copy}>
      <h2 id={`${slug}-title`}>{project.title}</h2>
      <p>{project.summary}</p>
      {result && (
        <div>
          <p className={styles.proof}>{project.proof}</p>
          <p className={styles.small}>{project.context}</p>
        </div>
      )}
      {children}
      <p className={styles.links}>
        <Link href={`/projects/${slug}`}>Read Case Study<span className="visually-hidden">: {project.title}</span></Link>
        {links}
      </p>
    </div>
  );
}
