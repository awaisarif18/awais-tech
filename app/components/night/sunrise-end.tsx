import type { ReactNode } from "react";
import { appointmentUrl } from "../../content/profile";
import { ridgePaths } from "./mountains";
import styles from "./night.module.css";
import { Ridges } from "./ridges";
import { Rise } from "./rise";

/** The mountains of the homepage's sunrise, with fewer points because they are drawn smaller. */
export const dawnRidges = ridgePaths([
  { seed: 3, frequency: 2.1, base: 660, height: 520, fill: "#c98f7c" },
  { seed: 12, frequency: 2.4, base: 780, height: 480, fill: "#8a6a72" },
  { seed: 27, frequency: 1.9, base: 900, height: 440, fill: "#4b5363" },
  { seed: 6, frequency: 1.6, base: 1080, height: 380, fill: "#12222b" },
], 130);

/**
 * The end of every page: the sun rises while the picture stays on screen, as on the homepage, and then there is one
 * thing to do. `children` replaces the booking button. Without JavaScript or with reduced motion the sun is up.
 */
export function SunriseEnd({ title, text, children }: { title: string; text: ReactNode; children?: ReactNode }) {
  return (
    <Rise className={styles.end} labelledBy="end-title">
      <div className={styles.view}>
        <i className={styles.daylight} />
        <i className={styles.sun} />
        <Ridges paths={dawnRidges} />
        <div className={styles.wrap}>
          <h2 id="end-title">{title}</h2>
          <p>{text}</p>
          {children ?? <a className={styles.button} href={appointmentUrl}>Book a Discovery Call</a>}
        </div>
      </div>
    </Rise>
  );
}
