import type { ReactNode } from "react";
import { surveyLiveAppUrl, type projects } from "../../../content/projects";
import night from "../../night/night.module.css";
import { SurveyDemo } from "../../survey-demo";
import { StepText } from "../step-text";
import { Jars, OneStamp, ReviewDesk, TheCount, ThreePasses, TiedTags, Tube, TwoPresses } from "./cabinets";
import { Machine } from "./machine";
import styles from "./paper.module.css";

/** One cabinet for each step after the walkthrough, in the order of app/content/projects.ts. */
const cabinets: ReactNode[] = [<ThreePasses key="passes" />, <Jars key="jars" />, <TwoPresses key="presses" />, <ReviewDesk key="desk" />, <TheCount key="count" />];

/** The story as a paper-sorting machine: the two halves of the answer fall from one cabinet to the next. */
export function PaperStory({ steps }: { steps: (typeof projects)[number]["steps"] }) {
  const [opening, tags, ...rest] = steps;
  return (
    <Machine className={`${night.wrap} ${styles.shop}`}>
      <section className={styles.bench}><StepText step={opening} /><OneStamp /></section>
      <section className={styles.bench} data-flip><StepText step={tags} /><TiedTags /></section>
      <div className={styles.walkthrough}><SurveyDemo liveUrl={surveyLiveAppUrl} /></div>
      {rest.map((step, index) => (
        <section key={step.title} className={styles.floor}>
          <Tube />
          <div className={styles.words}><StepText step={step} /></div>
          {cabinets[index]}
        </section>
      ))}
    </Machine>
  );
}
