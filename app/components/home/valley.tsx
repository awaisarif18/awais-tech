import styles from "./home.module.css";
import { TestLights } from "../night/test-lights";

/** The travel guide chatbot's test result. The lights themselves are in app/components/night/test-lights.tsx. */
export function Valley() {
  return (
    <section className={styles.valley} aria-labelledby="valley-title" data-sky="night" data-time="20:00">
      <div className={`${styles.wrap} ${styles.copy}`}>
        <h2 id="valley-title">I asked it 32 questions it had never seen</h2>
        <p>Each light is one question. It’s lit when the right page of the guide came first: <strong>30 of 32</strong>. For the other two, the right page was still in the top five.</p>
      </div>
      <div className={styles.land}><TestLights /></div>
    </section>
  );
}
