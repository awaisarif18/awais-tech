import { appointmentUrl } from "../../content/profile";
import styles from "./home.module.css";
import { ridgePaths } from "../night/mountains";
import { Ridges } from "../night/ridges";

const mountains = ridgePaths([
  { seed: 3, frequency: 2.1, base: 660, height: 520, fill: "#c98f7c" },
  { seed: 12, frequency: 2.4, base: 780, height: 480, fill: "#8a6a72" },
  { seed: 27, frequency: 1.9, base: 900, height: 440, fill: "#4b5363" },
  { seed: 6, frequency: 1.6, base: 1080, height: 380, fill: "#12222b" },
]);

/** The sun rises while this scene stays on screen. Links to #contact land at its end, in full daylight. */
export function Sunrise() {
  return (
    <section className={styles.dawn} aria-labelledby="contact-title" data-scene="dawn" data-sunrise="" data-sky="first" data-time="06:45" data-end="07:02">
      <span className={styles.landing} id="contact" />
      <div className={styles.hold} data-hold>
        <i className={styles.sun} />
        <Ridges paths={mountains} />
        <div className={styles.wrap}>
          <h2 id="contact-title">What Does Your Team Still Do by Hand?</h2>
          <p>Bring one workflow and an example you deal with today. We’ll map where the time goes and what a useful first version could handle.</p>
          <p>Choose a time for a Google Meet call.</p>
          <p><a className={styles.button} href={appointmentUrl}>Book a Discovery Call</a></p>
        </div>
      </div>
    </section>
  );
}
