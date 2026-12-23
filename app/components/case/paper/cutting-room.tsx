"use client";

import { useState, type CSSProperties, type ReactNode } from "react";
import { answers, feed, useAnswer } from "./answers";
import styles from "./paper.module.css";

/** The first screen of the survey case study: one answer as wide as the page, and scissors that cut it into its two opinions. */
export function CuttingRoom({ children }: { children: ReactNode }) {
  const { index, clauses } = useAnswer();
  // Each cut is a new sheet, so the animation starts again.
  const [cuts, setCuts] = useState(0);

  return (
    <header className={styles.room}>
      <div className={styles.sheet} key={cuts} aria-hidden="true">
        {clauses.map(({ text, theme, mood }) => (
          <p key={text} data-mood={mood} style={{ "--letters": Math.max(...clauses.map((clause) => clause.text.length)) } as CSSProperties}>
            <span>{text}</span>
            <b>{theme}, {mood}</b>
          </p>
        ))}
        <i className={styles.cut} />
        <svg className={styles.scissors} viewBox="0 0 300 200">
          <g className={styles.blade}><path d="M118 96L296 98Q280 82 132 74Z" fill="#e9eef0" /><path d="M126 86C96 92 74 112 62 128" stroke="#f1794a" strokeWidth="17" /><circle cx="40" cy="152" r="29" stroke="#f1794a" strokeWidth="17" /></g>
          <g className={styles.blade}><path d="M118 104L296 102Q280 118 132 126Z" fill="#b9c4c9" /><path d="M126 114C96 108 74 88 62 72" stroke="#d95f2b" strokeWidth="17" /><circle cx="40" cy="48" r="29" stroke="#d95f2b" strokeWidth="17" /></g>
          <circle cx="132" cy="100" r="7" fill="#5b3a2c" stroke="none" />
        </svg>
      </div>
      {children}
      <div className={styles.feed} role="group" aria-label="Feed the scissors an answer">
        <p>Feed it an answer</p>
        {answers.map((answer, number) => (
          <button key={number} type="button" aria-pressed={number === index} onClick={() => { feed(number); setCuts(cuts + 1); }}>
            {answer.map(({ text }) => text).join(" ")}
          </button>
        ))}
      </div>
    </header>
  );
}
