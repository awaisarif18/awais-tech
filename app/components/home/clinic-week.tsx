"use client";

import { useEffect, useState } from "react";
import styles from "./home.module.css";

const days = ["Mon", "Tue", "Wed", "Thu", "Fri"];
const free = "";
const week: [string, string[]][] = [
  ["1:30", [free, "Follow-up", free, free, "Consult"]],
  ["2:00", ["Review", free, "Follow-up", "Review", free]],
  ["2:30", [free, free, "slot", free, "Follow-up"]],
  ["3:00", ["Follow-up", free, "Assess", free, free]],
];

const steps = [
  { state: "booked", label: "Booked", status: "Wednesday 2:30 is booked." },
  { state: "open", label: "Open", status: "The 2:30 was cancelled. Checking the waitlist." },
  { state: "offered", label: "Offered", status: "The next eligible patient has the offer." },
  { state: "filled", label: "Filled", status: "They said yes. The slot is filled again." },
];
const last = steps.length - 1;

/** A week at the clinic. Cancelling the 2:30 plays the waitlist filling it again. */
export function ClinicWeek() {
  const [step, setStep] = useState(0);
  const running = step > 0 && step < last;
  const { state, label, status } = steps[step];

  useEffect(() => {
    if (!running) return;
    const timer = window.setTimeout(() => setStep(step + 1), 1500);
    return () => window.clearTimeout(timer);
  }, [running, step]);

  return (
    <div className={styles.calendar}>
      <div className={styles.week}>
        <table>
          <caption>Clinic calendar, 23–27 November</caption>
          <thead><tr><th scope="col">p.m.</th>{days.map((day) => <th key={day} scope="col">{day}</th>)}</tr></thead>
          <tbody>
            {week.map(([time, visits]) => (
              <tr key={time}>
                <th scope="row">{time}</th>
                {visits.map((visit, day) => (
                  <td key={days[day]}>
                    {visit === "slot" ? <span data-slot={state}>{label}</span> : visit && <span>{visit}</span>}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        <p className={styles.status} role="status">{status}</p>
      </div>
      {/* aria-disabled rather than disabled, so keyboard users keep their place while it runs. */}
      <button className={styles.button} type="button" aria-disabled={running} onClick={() => { if (!running) setStep(1); }}>
        {step === last ? "Cancel It Again" : "Cancel the 2:30"}
      </button>
    </div>
  );
}
