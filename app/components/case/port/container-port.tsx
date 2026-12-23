import type { ReactNode } from "react";
import type { projects } from "../../../content/projects";
import night from "../../night/night.module.css";
import { StepText } from "../step-text";
import { InvoiceCheck, Rollback, TaskLedger } from "./demos";
import { NightShift } from "./night-shift";
import styles from "./port.module.css";

/** What some steps bring along, by number, counted from 0. */
const extras: Record<number, ReactNode> = { 3: <TaskLedger />, 5: <InvoiceCheck />, 6: <Rollback /> };

const Sky = () => <><i className={styles.dusk} /><i className={styles.dawn} /></>;

/** The story as a night at a container port: every stage of the build is a container, and the crane stacks them while the words pass. */
export function ContainerPort({ steps }: { steps: (typeof projects)[number]["steps"] }) {
  return (
    <NightShift
      sky={<><Sky /><i className={styles.stars} /></>}
      ground={(
        <>
          <div className={styles.veil}><Sky /></div>
          <i className={styles.moon} />
          <div className={styles.sea}><i /><i /><i /></div>
          <div className={styles.quay} />
          <svg className={styles.house} viewBox="0 0 230 150">
            <path d="M8 66L78 14L148 66V150H8Z" fill="#16202c" /><path d="M0 70L78 8L156 70L148 78L78 22L8 78Z" fill="#26384b" />
            <rect className={styles.window} x="32" y="82" width="38" height="34" rx="2" /><path d="M51 82V116M32 99H70" stroke="#16202c" strokeWidth="3" />
            <rect x="94" y="88" width="30" height="62" rx="2" fill="#0c141d" />
            <path d="M178 96H226V150H178Z" fill="#33465a" /><path d="M172 98L202 78L232 98Z" fill="#4b6178" /><circle cx="202" cy="119" r="8" fill="#ffd98a" /><path d="M202 124V138M202 131H208M202 137H207" stroke="#ffd98a" strokeWidth="4" />
          </svg>
        </>
      )}
    >
      {steps.map((step, index) => (
        <section key={step.title} className={`${night.wrap} ${styles.leg}`}>
          <div data-leg><StepText step={step} />{extras[index]}</div>
        </section>
      ))}
    </NightShift>
  );
}
