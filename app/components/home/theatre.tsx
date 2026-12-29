import Link from "next/link";
import home from "./home.module.css";
import { ProjectCopy } from "./project-copy";
import { TheatreNight } from "./theatre-night";
import styles from "./theatre.module.css";

export function Theatre() {
  return (
    <section className={styles.theatre} aria-labelledby="undo-title" data-sky="night" data-time="20:25">
      <div className={home.wrap}>
        <TheatreNight><ProjectCopy slug="undo" links={<Link href="/projects/undo#undo-demo">Direct a Rehearsal</Link>} /></TheatreNight>
      </div>
    </section>
  );
}
