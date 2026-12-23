import styles from "./home.module.css";
import { ProjectCopy } from "./project-copy";
import { WaitlistStory } from "./waitlist-story";

export function Clinic() {
  return (
    <section className={styles.clinic} aria-labelledby="clinic-waitlist-automation-title" data-sky="night" data-time="20:50">
      <div className={styles.wrap}>
        <ProjectCopy slug="clinic-waitlist-automation" />
        <WaitlistStory />
      </div>
    </section>
  );
}
