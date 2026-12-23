"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import night from "../components/night/night.module.css";
import styles from "./project-trail.module.css";

export type TrailProject = {
  slug: string; kind: string; title: string; summary: string; proof: string; context: string;
  picture: { src: string; alt: string; width: number; height: number };
};

/** Five lamps on one trail. The open project lights its lamp, and its picture and sky fill the scene. */
export function ProjectTrail({ projects, children }: { projects: TrailProject[]; children: ReactNode }) {
  const [open, setOpen] = useState(0);
  // Only the first picture loads with the page. The others follow once it's quiet, so switching is instant.
  const [settled, setSettled] = useState(false);
  const pressed = useRef<{ button: HTMLButtonElement; top: number } | null>(null);

  useEffect(() => {
    const load = () => setSettled(true);
    if (!("requestIdleCallback" in window)) {
      const timer = setTimeout(load, 1500);
      return () => clearTimeout(timer);
    }
    const idle = window.requestIdleCallback(load, { timeout: 4000 });
    return () => window.cancelIdleCallback(idle);
  }, []);

  // On phones the picture above closes at the same moment, so the page moves along to keep the pressed title in place.
  useLayoutEffect(() => {
    if (!pressed.current) return;
    const { button, top } = pressed.current;
    pressed.current = null;
    window.scrollBy({ top: button.getBoundingClientRect().top - top, behavior: "instant" });
  }, [open]);

  return (
    <section className={styles.stage} aria-labelledby="projects-title">
      <noscript><style>{`[data-trail] [data-more]{grid-template-rows:1fr!important}[data-trail] [data-more]>div{visibility:visible!important}`}</style></noscript>
      <div className={night.wrap}>
        {children}
        <ol className={styles.trail} data-trail>
          {projects.map(({ slug, kind, title, summary, proof, context, picture }, index) => (
            <li key={slug} data-open={index === open || undefined}>
              <h2>
                <button
                  type="button" aria-expanded={index === open} aria-controls={`${slug}-more`}
                  onClick={(event) => {
                    pressed.current = { button: event.currentTarget, top: event.currentTarget.getBoundingClientRect().top };
                    setOpen(index);
                  }}
                >{title}</button>
              </h2>
              <i className={styles.sky} data-kind={kind} />
              <div className={styles.more} id={`${slug}-more`} data-more>
                <div>
                  {(index === 0 || settled) && (
                    <div className={styles.picture} data-kind={kind}>
                      <Image
                        src={picture.src} alt={picture.alt} width={picture.width} height={picture.height} sizes="(max-width: 800px) 100vw, 74vw"
                        loading="eager" fetchPriority={index === 0 ? "high" : "low"}
                      />
                    </div>
                  )}
                  <p>{summary}</p>
                  <p className={night.proof}>{proof}</p>
                  <p className={night.small}>{context}</p>
                  <Link className={night.link} href={`/projects/${slug}`}>Read Case Study<span className="visually-hidden">: {title}</span></Link>
                </div>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
