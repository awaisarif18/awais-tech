"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import styles from "./survey-slips.module.css";
import { splitReview } from "./review-words";

const first = "Good flavour. Hard to open.";
const examples = ["The lemon flavour was bright, but the can was hard to open.", "The sweetness was fine, but it left a bitter aftertaste."];
const tilts = [-2.4, 1.8, -1, 2.6, -1.8, 1.2];

/** Type a review and it falls apart into its separate points. Nothing typed here leaves the browser. */
export function SurveySlips() {
  const [review, setReview] = useState(first);
  const [shown, setShown] = useState(first);
  const field = useRef<HTMLTextAreaElement>(null);
  const slips = splitReview(shown);

  // Waits for a pause in the typing, so the slips don't jump at every letter.
  useEffect(() => {
    if (review === shown) return;
    const timer = window.setTimeout(() => setShown(review), 350);
    return () => window.clearTimeout(timer);
  }, [review, shown]);

  // Browsers without field-sizing keep a fixed height, so the box is grown by hand there.
  useEffect(() => {
    if (!field.current || CSS.supports("field-sizing", "content")) return;
    field.current.style.height = "auto";
    field.current.style.height = `${field.current.scrollHeight}px`;
  }, [review]);

  return (
    <div className={styles.desk} data-typed={shown !== first || undefined}>
      <label htmlFor="home-review">Type a review and watch it come apart</label>
      <textarea id="home-review" ref={field} rows={2} maxLength={180} value={review} onChange={(event) => setReview(event.target.value)} aria-describedby="home-review-note" />
      <div className={styles.tries}>
        <span>Or try</span>
        {examples.map((example) => <button key={example} type="button" onClick={() => { setReview(example); setShown(example); }}>{example}</button>)}
      </div>
      <ul className={styles.slips} aria-live="polite" aria-label="The review’s separate points">
        {slips.map(({ text, theme, mood }, index) => (
          <li key={`${shown}-${index}`} data-mood={mood} style={{ "--i": index, "--tilt": `${tilts[index]}deg` } as CSSProperties}>
            <strong>{text}</strong>
            <span>{theme}, {mood}</span>
          </li>
        ))}
      </ul>
      <p className={styles.note} id="home-review-note">This is a simple word-matching demo, not the model from the case study.</p>
    </div>
  );
}
