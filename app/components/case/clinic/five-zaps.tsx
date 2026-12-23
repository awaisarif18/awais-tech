import type { ReactNode } from "react";
import type { projects } from "../../../content/projects";
import { ClinicDemo } from "../../clinic-demo";
import night from "../../night/night.module.css";
import { StepText } from "../step-text";
import styles from "./clinic.module.css";
import { FollowBoard } from "./follow-board";

/** What each Zap leaves behind, drawn as the thing itself. The three built Zaps are the ones between Google Sheets and the patient. */
const zaps: { built: boolean; trace: ReactNode }[] = [
  { built: false, trace: <div className={styles.sheet}><b>Slot</b><b>Type</b><b>Status</b><span>Wed 2:30 p.m.</span><span>Physiotherapy review</span><span data-tone="open">Open</span></div> },
  { built: true, trace: <div className={styles.mail}><p>To Emily Carter</p><strong>A 2:30 slot just opened</strong><div><i>Accept</i><i>Decline</i></div></div> },
  { built: true, trace: <div className={styles.mail}><p>To reception</p><strong>Emily can’t make it</strong><p>The slot is open again. Next on the list: Michael Brooks.</p></div> },
  { built: true, trace: <div className={styles.timer}><svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="52" /><circle cx="60" cy="60" r="52" pathLength="1" /></svg><strong>5:00</strong></div> },
  { built: false, trace: <div className={styles.entry}><span>2:30</span><p><strong>Sarah Mitchell</strong>Physiotherapy review<em>Confirmation sent</em></p></div> },
];

/** The opening, the walkthrough, then the five Zaps beside a board that follows the reader. */
export function FiveZaps({ steps }: { steps: (typeof projects)[number]["steps"] }) {
  const [opening, overview, ...rest] = steps;
  return (
    <>
      <section className={`${night.wrap} ${styles.opening}`}><StepText step={opening} /></section>
      <div className={`${night.wrap} ${styles.walkthrough}`}><ClinicDemo /></div>
      <div className={`${night.wrap} ${styles.zaps}`}>
        <FollowBoard>
          <section data-stop><StepText step={overview} /></section>
          {rest.map((step, index) => (
            <section key={step.title} data-stop>
              <p className={styles.count}><b>{index + 1}</b> {zaps[index].built ? "Built and tested" : "Designed, shown in the walkthrough"}</p>
              <StepText step={step} />
              <div className={styles.trace} aria-hidden="true">{zaps[index].trace}</div>
            </section>
          ))}
        </FollowBoard>
      </div>
    </>
  );
}
