import type { ReactNode } from "react";
import { appointmentUrl } from "../../content/profile";
import { ridgePaths } from "./mountains";
import styles from "./night.module.css";
import { Ridges } from "./ridges";

/** The mountains of the homepage's sunrise, with fewer points because they are drawn smaller. */
export const dawnRidges = ridgePaths([
  { seed: 3, frequency: 2.1, base: 660, height: 520, fill: "#c98f7c" },
  { seed: 12, frequency: 2.4, base: 780, height: 480, fill: "#8a6a72" },
  { seed: 27, frequency: 1.9, base: 900, height: 440, fill: "#4b5363" },
  { seed: 6, frequency: 1.6, base: 1080, height: 380, fill: "#12222b" },
], 130);

/** The end of every page: the sun is up, and there is one thing to do. `children` replaces the booking button. */
export function SunriseEnd({ title, text, children }: { title: string; text: ReactNode; children?: ReactNode }) {
  return (
    <section className={styles.end} aria-labelledby="end-title">
      <i className={styles.sun} />
      <Ridges paths={dawnRidges} />
      <div className={styles.wrap}>
        <h2 id="end-title">{title}</h2>
        <p>{text}</p>
        {children ?? <a className={styles.button} href={appointmentUrl}>Book a Discovery Call</a>}
      </div>
    </section>
  );
}
