"use client";

import { useEffect, useState, type ReactNode } from "react";
import styles from "./clinic.module.css";
import { SlotRow, type Slot } from "./flap-board";

/** One afternoon on the board, in the order of the walkthrough: a decline, no reply, then a yes. */
const afternoon: (Slot & { wait: number })[] = [
  { patient: "JOHN MILLER", status: "BOOKED", tone: "booked", wait: 2100 },
  { patient: "JOHN MILLER", status: "CANCELLED", tone: "open", wait: 2300 },
  { patient: "EMILY CARTER", status: "OFFERED", tone: "offered", wait: 2300 },
  { patient: "EMILY CARTER", status: "DECLINED", tone: "open", wait: 1900 },
  { patient: "MICHAEL BROOKS", status: "OFFERED", tone: "offered", wait: 2300 },
  { patient: "MICHAEL BROOKS", status: "NO REPLY", tone: "open", wait: 1900 },
  { patient: "SARAH MITCHELL", status: "OFFERED", tone: "offered", wait: 2300 },
  { patient: "SARAH MITCHELL", status: "BOOKED", tone: "booked", wait: 0 },
];
const last = afternoon.length - 1;

/** The first screen of the clinic case study: the flip board, the title, and a row of chairs with one that matters. */
export function WaitingRoom({ children }: { children: ReactNode }) {
  const [now, setNow] = useState(last);
  const slot = afternoon[now];

  // Plays once by itself, a moment after the page has settled.
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setTimeout(() => setNow(0), 1400);
    return () => window.clearTimeout(timer);
  }, []);
  useEffect(() => {
    if (now === last) return;
    const timer = window.setTimeout(() => setNow(now + 1), afternoon[now].wait);
    return () => window.clearTimeout(timer);
  }, [now]);

  return (
    <header className={styles.room} data-tone={slot.tone}>
      <div className={styles.board} aria-hidden="true">
        <p><span>Time</span><span>Patient</span><span>Status</span></p>
        <SlotRow time="2:00" slot={{ patient: "FOLLOW UP", status: "BOOKED", tone: "quiet" }} />
        <SlotRow slot={slot} />
        <SlotRow time="3:00" slot={{ patient: "ASSESSMENT", status: "BOOKED", tone: "quiet" }} />
      </div>
      {children}
      <div className={styles.chairs} aria-hidden="true">
        {Array.from({ length: 9 }, (_, index) => (
          <svg key={index} viewBox="0 0 100 130" data-chosen={index === 6 || undefined}>
            {index === 6 && <path className={styles.light} d="M40 -150H60L116 122H-16Z" />}
            <path className={styles.seat} d="M20 8Q50 2 80 8Q84 40 78 66H22Q16 40 20 8ZM14 72H86Q90 84 82 88H18Q10 84 14 72Z" />
            <path className={styles.legs} d="M24 88L18 126M76 88L82 126M8 62V84M92 62V84" />
            {index === 6 && <g className={styles.ticket}><rect x="27" y="24" width="46" height="26" rx="5" /><text x="50" y="42.5">2:30</text></g>}
          </svg>
        ))}
      </div>
      <button className={styles.again} type="button" onClick={() => setNow(0)} disabled={now !== last}>Cancel the 2:30 Again</button>
    </header>
  );
}
