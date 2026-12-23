import styles from "./home.module.css";
import { ProjectCopy } from "./project-copy";
import { SurveySlips } from "../night/survey-slips";

export function Survey() {
  return (
    <section className={styles.survey} id="projects" aria-labelledby="survey-theme-analysis-title" data-sky="ember" data-time="18:05">
      <div className={styles.wrap}>
        <ProjectCopy slug="survey-theme-analysis" />
        <SurveySlips />
      </div>
    </section>
  );
}
