import Image from "next/image";
import type { CSSProperties } from "react";
import { approach } from "../../content/profile";
import styles from "./home.module.css";
import { trail } from "./mountains";

/** Three steps up a ridge, with his portrait behind it. */
export function Trail() {
  return (
    <section className={styles.trail} aria-labelledby="trail-title" data-scene="trail" data-sky="predawn" data-time="05:20">
      <Image className={styles.portrait} src="/images/home/portrait.webp" alt="Awais Arif in a dark jacket and cap with mountains behind him" width={1600} height={1066} sizes="(max-width: 800px) 520px, 100vw" />
      <svg viewBox="0 0 2000 2000" preserveAspectRatio="none" aria-hidden="true">
        <path className={styles.hill} d={trail.hill} />
        <path className={styles.path} d={trail.path} pathLength={1} />
      </svg>
      <div className={styles.wrap}>
        <h2 id="trail-title">How I Work</h2>
        <p>{approach.intro}</p>
      </div>
      <ol>
        {approach.steps.map(({ title, text }, index) => (
          <li key={title} style={{ "--x": `${trail.stops[index].left}%`, "--y": `${trail.stops[index].top}%` } as CSSProperties}>
            <h3>{title}</h3>
            <p>{text}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
