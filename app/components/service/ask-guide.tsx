"use client";

import { useState } from "react";
import styles from "./demos.module.css";

const questions = [
  { ask: "Where can I refuel before Khunjerab?", from: "Travel guide, PDF pages 6–8", answer: "Refuel at Sost.", found: true },
  { ask: "Plan a trip to Kathmandu", from: "Travel guide, all 92 pages", answer: "Not supported by the guide.", found: false },
];

/** Two questions from the travel guide's tests: one it can answer from a page, and one it refuses. */
export function AskGuide() {
  const [chosen, setChosen] = useState(0);
  const { from, answer, found } = questions[chosen];
  return (
    <div className={styles.demo}>
      <div className={styles.choices} role="group" aria-label="Ask the travel guide">
        {questions.map(({ ask }, index) => <button key={ask} type="button" aria-pressed={index === chosen} onClick={() => setChosen(index)}>{ask}</button>)}
      </div>
      <div className={styles.papers}>
        <div className={styles.paper} role="status">
          <p className={styles.from}>{from}</p>
          <i /><i /><i />
          <p className={styles.found} data-found={found || undefined}>{answer}</p>
          <i /><i /><i /><i />
        </div>
      </div>
    </div>
  );
}
