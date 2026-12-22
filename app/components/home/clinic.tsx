import { ClinicWeek } from "./clinic-week";
import styles from "./home.module.css";
import { ProjectCopy } from "./project-copy";

export function Clinic() {
  return (
    <section className={styles.clinic} aria-labelledby="clinic-waitlist-automation-title" data-sky="night" data-time="20:50">
      <div className={styles.wrap}>
        <ProjectCopy slug="clinic-waitlist-automation" />
        <ClinicWeek />
      </div>
    </section>
  );
}
