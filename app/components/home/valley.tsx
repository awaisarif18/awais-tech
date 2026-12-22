import type { CSSProperties } from "react";
import styles from "./home.module.css";
import { ridgePaths, valleyLights } from "./mountains";
import { Ridges } from "./ridges";

const land = ridgePaths([
  { seed: 3, frequency: 2.2, base: 600, height: 500, fill: "#122135" },
  { seed: 8, frequency: 2.6, base: 740, height: 440, fill: "#0d192a" },
  { seed: 21, frequency: 1.7, base: 860, height: 340, fill: "#091321" },
  { seed: 5, frequency: 2.3, base: 1080, height: 260, fill: "#0c1623" },
]);

// Of the 32 held-out questions, 30 put the right page first (93.75% Hit@1). All 32 had it in the top five.
const missed = [11, 24];

/** One light for each test question. To use a photo instead, replace <Ridges> with an <Image>. */
export function Valley() {
  return (
    <section className={styles.valley} aria-labelledby="valley-title" data-sky="night" data-time="20:00">
      <div className={`${styles.wrap} ${styles.copy}`}>
        <h2 id="valley-title">I asked it 32 questions it had never seen</h2>
        <p>Each light is one question. It’s lit when the right page of the guide came first: <strong>30 of 32</strong>. For the other two, the right page was still in the top five.</p>
      </div>
      <div className={styles.land}>
        <Ridges paths={land} />
        <div className={styles.lights} data-lights role="img" aria-label="32 lights in a dark valley. 30 are lit and 2 are not.">
          {valleyLights.map(({ x, y }, index) => (
            <i key={index} data-missed={missed.includes(index) || undefined} style={{ left: `${x}%`, top: `${y}%`, "--wait": `${(index * 37 % 32) * 70}ms` } as CSSProperties} />
          ))}
        </div>
      </div>
    </section>
  );
}
