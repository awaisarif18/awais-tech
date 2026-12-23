"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import styles from "./clinic.module.css";
import { SlotRow, type Slot } from "./flap-board";

/** What the board says at each step: the overview, then the five Zaps. */
const board: Slot[] = [
  { patient: "WHO IS NEXT", status: "CANCELLED", tone: "open" },
  { patient: "EMPTY SLOT", status: "OPEN", tone: "open" },
  { patient: "EMILY CARTER", status: "OFFERED", tone: "offered" },
  { patient: "EMILY CARTER", status: "DECLINED", tone: "open" },
  { patient: "MICHAEL BROOKS", status: "NO REPLY", tone: "open" },
  { patient: "SARAH MITCHELL", status: "BOOKED", tone: "booked" },
];

/** Keeps the board in view and turns it as each step passes the middle of the screen. */
export function FollowBoard({ children }: { children: ReactNode }) {
  const steps = useRef<HTMLDivElement>(null);
  const [now, setNow] = useState(0);

  useEffect(() => {
    if (!steps.current) return;
    const stops = [...steps.current.querySelectorAll("[data-stop]")];
    const watcher = new IntersectionObserver((entries) => {
      for (const entry of entries) if (entry.isIntersecting) setNow(stops.indexOf(entry.target));
    }, { rootMargin: "-52% 0px -47% 0px" });
    stops.forEach((stop) => watcher.observe(stop));
    return () => watcher.disconnect();
  }, []);

  return (
    <>
      <div className={styles.follow} aria-hidden="true">
        <div className={styles.board}>
          <SlotRow slot={board[now]} />
          <ol>{board.slice(1).map((_, index) => <li key={index} data-lit={index < now || undefined} data-now={index === now - 1 || undefined}>{index + 1}</li>)}</ol>
        </div>
      </div>
      <div className={styles.steps} ref={steps}>{children}</div>
    </>
  );
}
