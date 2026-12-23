"use client";

import { useEffect, useState } from "react";
import night from "../../night/night.module.css";
import { usePlayback } from "../../night/use-playback";
import styles from "./port.module.css";

const tasks = ["Plan the work", "Build it", "Run the checks", "Review the result", "Send the report"];

/** The task ledger. Stop the run anywhere: it goes on from the last tick, not from the start. */
export function TaskLedger() {
  const [done, setDone] = useState(tasks.length);
  const [running, setRunning] = useState(false);
  const [resumed, setResumed] = useState<number | null>(null);

  useEffect(() => {
    if (!running) return;
    const timer = window.setTimeout(() => {
      setDone(done + 1);
      if (done + 1 >= tasks.length) setRunning(false);
    }, 1300);
    return () => window.clearTimeout(timer);
  }, [running, done]);

  const finished = done >= tasks.length;
  function press() {
    if (running) return setRunning(false);
    setResumed(finished ? null : done);
    if (finished) setDone(0);
    setRunning(true);
  }
  const said = running ? `${tasks[done]}…` : finished ? (resumed === null ? "Everything is ticked off." : `Finished. ${resumed ? `The first ${resumed === 1 ? "step" : `${resumed} steps`} didn’t run twice.` : ""}`) : `Stopped. ${done} of ${tasks.length} saved.`;
  return (
    <div className={styles.ledger}>
      <ol>
        {tasks.map((task, index) => <li key={task} data-done={index < done || undefined} data-now={(running && index === done) || undefined}><i>{index < done ? "✓" : ""}</i>{task}</li>)}
      </ol>
      <p role="status">{said}</p>
      <button type="button" className={night.button} onClick={press}>{running ? "Stop the Run" : finished ? "Start a Run" : "Go On from the Checkpoint"}</button>
    </div>
  );
}

const papers = [
  { name: "Invoice", price: "$12", note: "per unit, 100 units", mark: "" },
  { name: "Purchase order", price: "$12", note: "per unit", mark: "Matches" },
  { name: "Contract", price: "$10", note: "per unit", mark: "$2 less" },
];
const found = ["Reading the invoice.", "The purchase order agrees.", "The contract doesn’t.", "Flagged: $200 across 100 units."];

/** The invoice reviewer's demo case: two papers agree and the third doesn't. */
export function InvoiceCheck() {
  const { step, play, live } = usePlayback(found.length - 1);
  return (
    <div className={styles.invoice}>
      <ul>
        {papers.map(({ name, price, note, mark }, index) => (
          <li key={name} data-ahead={index > step || undefined} data-differs={index === 2 || undefined}>
            <span>{name}</span> <strong>{price}</strong> <span>{note}</span>
            {mark && <em>{mark}</em>}
          </li>
        ))}
      </ul>
      <p className={styles.flag} role="status" aria-live={live}>{found[step]}</p>
      <button type="button" className={night.button} onClick={play}>Check the Invoice</button>
    </div>
  );
}

const release = ["The new release goes live.", "Something is wrong with it.", "The previous build is back."];

/** A bad release comes off, and the build that was kept goes back on. */
export function Rollback() {
  const { step, play, live } = usePlayback(release.length - 1, 1500);
  return (
    <div className={styles.rollback}>
      <div data-step={step} aria-hidden="true">
        <p><b>Live site</b></p>
        <div><b>Previous build</b><span>{step === 2 ? "live" : "kept"}</span></div>
        <div><b>New release</b><span>{step === 0 ? "live" : "failing"}</span></div>
      </div>
      <p role="status" aria-live={live}>{release[step]}</p>
      <button type="button" className={night.button} onClick={play}>Ship a Bad Release</button>
    </div>
  );
}
