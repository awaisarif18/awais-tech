import { bio, experience } from "../../content/profile";
import styles from "./home.module.css";

export function Experience() {
  return (
    <section className={styles.experience} id="experience" aria-labelledby="experience-title" data-sky="predawn" data-time="05:50">
      <div className={styles.wrap}>
        <h2 id="experience-title">Experience</h2>
        <ol>
          {experience.map(({ date, company, role, contribution }) => (
            <li key={company}>
              <div>
                <h3>{company}</h3>
                <p className={styles.job}>{role}, {date}</p>
              </div>
              <p>{contribution}</p>
            </li>
          ))}
        </ol>
        <div className={styles.bio}>{bio.map((line) => <p key={line}>{line}</p>)}</div>
      </div>
    </section>
  );
}
