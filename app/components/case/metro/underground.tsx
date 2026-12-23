import type { ReactNode } from "react";
import type { projects } from "../../../content/projects";
import night from "../../night/night.module.css";
import { StepText } from "../step-text";
import { MetroMap } from "./metro-map";
import styles from "./metro.module.css";
import { ChangeHere, Rooms, ServiceBoard, Signals, TraceTicket, TwoSigns } from "./stops";

/** One station for each step, in the order of app/content/projects.ts, and what stands beside it. `lines` is how many lines stop there. */
const stations: { name: string; lines: number; sight: ReactNode }[] = [
  { name: "Provider", lines: 1, sight: <TwoSigns /> },
  { name: "Gateway", lines: 1, sight: <ChangeHere /> },
  { name: "Rooms", lines: 3, sight: <Rooms /> },
  { name: "Accounts", lines: 1, sight: <Signals /> },
  { name: "Trace", lines: 2, sight: <TraceTicket /> },
  { name: "Restart", lines: 2, sight: <ServiceBoard /> },
];

/** The story as a map of an underground railway. The lines and trains are drawn in the browser (metro-map.tsx). */
export function Underground({ steps }: { steps: (typeof projects)[number]["steps"] }) {
  return (
    <MetroMap className={`${night.wrap} ${styles.map}`}>
      {steps.map((step, index) => {
        const { name, lines, sight } = stations[index];
        return (
          <section key={step.title} className={styles.leg} data-side={index % 2 ? "right" : "left"} data-leg>
            <div className={styles.words}><StepText step={step} /></div>
            <div className={styles.sight}>
              <i className={styles.station} data-station data-lines={lines} />
              <p className={styles.name} aria-hidden="true">{name}</p>
              {sight}
            </div>
          </section>
        );
      })}
    </MetroMap>
  );
}
