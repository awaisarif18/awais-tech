"use client";

import { useState, type CSSProperties } from "react";
import { responses, sentiments, themes, type Sentiment, type Theme } from "../../survey-demo-data";
import { useAnswer } from "./answers";
import styles from "./paper.module.css";

const at = (value: number) => ({ "--at": value }) as CSSProperties;

/** The two halves on their way down. They keep to the middle of the screen, so they fall as you scroll. */
export function Tube() {
  const { clauses } = useAnswer();
  return (
    <div className={styles.tube} aria-hidden="true">
      <div className={styles.falling}>{clauses.map(({ text, mood }) => <span key={text} data-mood={mood}>{text}</span>)}</div>
    </div>
  );
}

/** The usual way: one stamp for the whole answer. */
export function OneStamp() {
  const { clauses } = useAnswer();
  return (
    <div className={styles.oneStamp} data-works aria-hidden="true">
      <p>{clauses.map(({ text }) => text).join(" ")}<b>Neutral</b></p>
      <i />
    </div>
  );
}

/** Each tag is tied to the words it came from. */
export function TiedTags() {
  const { clauses } = useAnswer();
  return (
    <div className={styles.tied} data-works aria-hidden="true">
      {clauses.map(({ text, theme, mood }) => (
        <div key={text} data-mood={mood}>
          <p>{text}</p>
          <svg viewBox="0 0 120 90"><path d="M8 6C20 62 74 22 112 74" /></svg>
          <b>{theme}<small>{mood}</small></b>
        </div>
      ))}
    </div>
  );
}

/** Three windows, one for each pass. */
export function ThreePasses() {
  const { clauses } = useAnswer();
  return (
    <div className={`${styles.cabinet} ${styles.passes}`} data-works aria-hidden="true">
      <div style={at(.2)}>
        <b>1</b>
        <svg viewBox="0 0 200 112"><path d="M18 100A82 82 0 0 1 182 100" /><path className={styles.bad} d="M18 100A82 82 0 0 1 58 30" /><path className={styles.good} d="M142 30A82 82 0 0 1 182 100" /><path className={styles.needle} d="M100 100V34" /><circle cx="100" cy="100" r="9" /></svg>
        <p>The whole answer: mixed</p>
      </div>
      <div style={at(.45)}>
        <b>2</b>
        <ul>{clauses.map(({ text, theme }) => <li key={text}><span>{text.replace(/[.,]$/, "")}</span><i />{theme}</li>)}</ul>
        <p>Phrases find their group</p>
      </div>
      <div style={at(.7)}>
        <b>3</b>
        <ul className={styles.scored}>{clauses.map(({ theme, mood }) => <li key={theme} data-mood={mood}>{theme}<strong>{mood === "positive" ? "+" : "−"}</strong></li>)}</ul>
        <p>Themes, then a score for each</p>
      </div>
    </div>
  );
}

/** The sample answers from the walkthrough, sorted. With fewer jars, close themes share one. */
const jarSets: { label: string; jars: { name: string; themes: Theme[] }[] }[] = [
  { label: "Let themes emerge", jars: (Object.keys(themes) as Theme[]).map((theme) => ({ name: themes[theme], themes: [theme] })) },
  { label: "Ask for three", jars: [{ name: "Taste", themes: ["flavour", "sweetness", "aftertaste"] }, { name: "Packaging", themes: ["packaging"] }, { name: "Fizz", themes: ["carbonation"] }] },
];
const tags = responses.flatMap((response) => response.tags);

export function Jars() {
  const [set, setSet] = useState(0);
  const { jars } = jarSets[set];
  return (
    <div className={`${styles.cabinet} ${styles.jars}`} data-works>
      <div className={styles.shelf} data-jars={jars.length} role="img" aria-label={`Jars of sample phrases: ${jars.map((jar) => `${jar.name}, ${tags.filter((tag) => jar.themes.includes(tag.theme)).length}`).join("; ")}`}>
        {jars.map((jar, number) => {
          const slips = tags.filter((tag) => jar.themes.includes(tag.theme));
          return (
            <div key={`${set}-${jar.name}`}>
              <div className={styles.jar}>
                {slips.map((tag, index) => <i key={tag.evidence} data-mood={tag.sentiment.toLowerCase()} style={{ "--i": index, "--at": .12 + (index * 5 + number * 3) % 11 * .055, "--turn": `${(index * 47 + number * 31) % 25 - 12}deg` } as CSSProperties} />)}
              </div>
              <b>{jar.name}</b><span>{slips.length}</span>
            </div>
          );
        })}
      </div>
      <div className={styles.lever} role="group" aria-label="Number of themes">
        {jarSets.map(({ label }, index) => <button key={label} type="button" aria-pressed={index === set} onClick={() => setSet(index)}>{label}</button>)}
      </div>
      <p>{tags.length} phrases from the 12 sample answers in the walkthrough</p>
    </div>
  );
}

/** A press for each clause. */
export function TwoPresses() {
  const { clauses } = useAnswer();
  return (
    <div className={`${styles.cabinet} ${styles.presses}`} data-works aria-hidden="true">
      {clauses.map(({ text, theme, mood }, index) => (
        <div key={text} data-mood={mood} style={at(.42 + index * .26)}>
          <i><b>{mood === "positive" ? "+" : "−"}</b></i>
          <p>{text}<em>{theme}: {mood}</em></p>
        </div>
      ))}
    </div>
  );
}

const reviewed = responses.find(({ id }) => id === 8)!.tags[0];

/** The reviewer's desk: change a tag, and the change is written down. */
export function ReviewDesk() {
  const [labels, setLabels] = useState<Sentiment[]>([]);
  const now = labels.at(-1) ?? reviewed.sentiment;
  return (
    <div className={`${styles.cabinet} ${styles.desk}`}>
      <p className={styles.slip} data-mood={now.toLowerCase()}>{reviewed.evidence}<em>{themes[reviewed.theme]}: {now.toLowerCase()}</em></p>
      <div className={styles.lever} role="group" aria-label="Correct the tag">
        {sentiments.map((label) => <button key={label} type="button" aria-pressed={label === now} onClick={() => label !== now && setLabels([...labels, label])}>{label}</button>)}
      </div>
      <ol className={styles.ledger} aria-live="polite">
        <li><b>Model</b> {reviewed.sentiment}</li>
        {labels.map((label, index) => ({ label, number: index + 1 })).slice(-3).map(({ label, number }) => <li key={number}><b>Revision {number}</b> {label}</li>)}
      </ol>
      <p className={styles.resting}><i />{labels.length ? "Saved. The models didn’t run again." : "The models are resting. Correct the tag."}</p>
    </div>
  );
}

/** 500 slips of paper, and the two results. */
export function TheCount() {
  return (
    <div className={`${styles.cabinet} ${styles.count}`} data-works aria-hidden="true">
      <svg viewBox="0 0 500 160"><defs><pattern id="paper-slip" width="10" height="16" patternUnits="userSpaceOnUse"><rect x="1" y="2" width="7.6" height="12" rx="1" /></pattern></defs><rect width="500" height="160" fill="url(#paper-slip)" /></svg>
      <p>500 answers</p>
      <div style={{ "--share": .8 } as CSSProperties}><strong>80%</strong><span>theme matching</span><i /></div>
      <div style={{ "--share": .94 } as CSSProperties}><strong>94%</strong><span>sentiment accuracy</span><i /></div>
    </div>
  );
}
