import type { CaseText, projects } from "../../content/projects";
import styles from "./case.module.css";

type Step = (typeof projects)[number]["steps"][number];

/** The words of one step. */
export function StepText({ step }: { step: Step }) {
  return (
    <div className={styles.text}>
      <h2>{step.title}</h2>
      {step.body.map((text, index) => <Paragraph key={index} text={text} />)}
    </div>
  );
}

export function Paragraph({ text }: { text: CaseText }) {
  if (typeof text === "string") return <p>{text}</p>;
  return (
    <p>
      {text.map((part, index) => typeof part === "string" ? part : <strong key={index} data-tone={part.tone}>{part.strong}</strong>)}
    </p>
  );
}
