"use client";

import { useState } from "react";
import { usePlayback } from "../night/use-playback";
import styles from "./demos.module.css";

type Run = { label: string; from: string; lines: { mark?: string; text: string }[]; result: string; good: boolean };

/** A job that runs line by line on a sheet of paper. The visitor picks how it goes. */
export function RunLog({ label, runs }: { label: string; runs: Run[] }) {
  const longest = Math.max(...runs.map(({ lines }) => lines.length));
  const [chosen, setChosen] = useState(0);
  const { step, play, live } = usePlayback(longest, 700);
  const { from, lines, result, good } = runs[chosen];
  const done = step >= lines.length;
  return (
    <div className={styles.demo}>
      <div className={styles.choices} role="group" aria-label={label}>
        {runs.map((run, index) => <button key={run.label} type="button" aria-pressed={index === chosen} onClick={() => { setChosen(index); play(); }}>{run.label}</button>)}
      </div>
      <div className={styles.papers}>
        <div className={styles.paper}>
          <p className={styles.from}>{from}</p>
          <ol className={styles.log} style={{ minBlockSize: `${longest * 2.3}rem` }}>
            {lines.map(({ mark, text }, index) => <li key={text} data-ahead={index > step || undefined}>{mark && <b>{mark}</b>} {text}</li>)}
          </ol>
          <p className={styles.found} data-found={good || undefined} data-ahead={!done || undefined} role="status" aria-live={live}>{done ? result : "Working…"}</p>
        </div>
      </div>
    </div>
  );
}
