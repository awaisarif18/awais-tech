import Image from "next/image";
import type { CSSProperties } from "react";
import { approach } from "../../content/profile";
import styles from "./home.module.css";
import { ridgePaths, trail } from "../night/mountains";
import { Ridges } from "../night/ridges";

// On phones each step stands on a ridge of its own, the nearest one darkest.
const folds = [
  { seed: 4, frequency: 1.1, base: 300, height: 260, fill: "#1c2848" },
  { seed: 15, frequency: 1.3, base: 300, height: 260, fill: "#131d37" },
  { seed: 26, frequency: 1.2, base: 300, height: 260, fill: "#0b1220" },
].map((ridge) => ridgePaths([ridge], 110));
// The path between them, from side to side, in a drawing 100 wide and 300 tall: one step for every 100.
const switchbacks = "M58 0C58 16 7 12 7 38V62C7 94 93 84 93 118V160C93 194 7 184 7 218V300";

/** Three steps up a ridge, with his portrait behind it. On phones the trail winds down the page instead. */
export function Trail() {
  return (
    <section className={styles.trail} aria-labelledby="trail-title" data-scene="trail" data-sky="predawn" data-time="05:20">
      <Image className={styles.portrait} src="/images/home/portrait.webp" alt="Awais Arif in a dark jacket and cap with mountains behind him" width={1600} height={1066} sizes="(max-width: 800px) 660px, 100vw" />
      <svg viewBox="0 0 2000 2000" preserveAspectRatio="none" aria-hidden="true">
        <path className={styles.hill} d={trail.hill} />
        <path className={styles.path} d={trail.path} pathLength={1} />
      </svg>
      <div className={styles.wrap}>
        <h2 id="trail-title">How I Work</h2>
        <p>{approach.intro}</p>
      </div>
      <ol data-climb>
        <li className={styles.switchbacks} role="presentation" aria-hidden="true">
          {[styles.unlit, styles.lit].map((name) => (
            <svg key={name} className={name} viewBox="0 0 100 300" preserveAspectRatio="none"><path d={switchbacks} /></svg>
          ))}
        </li>
        {approach.steps.map(({ title, text }, index) => (
          <li key={title} style={{ "--x": `${trail.stops[index].left}%`, "--y": `${trail.stops[index].top}%` } as CSSProperties}>
            <Ridges className={styles.fold} paths={folds[index]} />
            <h3>{title}</h3>
            <p>{text}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
