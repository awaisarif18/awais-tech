"use client";

import { useEffect, useState } from "react";
import styles from "./clinic.module.css";

const wheel = " ABCDEFGHIJKLMNOPQRSTUVWXYZ:0123456789";
const tick = 48;

/** The letters each tile passes on its way to the new text. Tiles further right take a little longer, as on a real board. */
function turns(text: string, length: number) {
  return Array.from({ length }, (_, index) => {
    const end = Math.max(0, wheel.indexOf(text[index] ?? " "));
    const steps = 4 + (index * 7) % 5 + Math.floor(index / 3);
    return Array.from({ length: steps + 1 }, (_, step) => wheel[(end - steps + step + wheel.length * 2) % wheel.length]);
  });
}

/** A line of letter tiles that flip to each new text. Starts still, so it is right without JavaScript too. */
export function Flaps({ text, length, tone }: { text: string; length: number; tone?: string }) {
  const [shown, setShown] = useState({ text, step: Infinity });
  // A new text starts the tiles from the first step again.
  if (shown.text !== text) setShown({ text, step: 0 });
  const letters = turns(text, length);
  const longest = Math.max(...letters.map((way) => way.length));
  const turning = shown.step < longest;

  // Steps follow the clock, not the number of drawings, so a slow phone finishes on time too.
  useEffect(() => {
    if (!turning) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const now = requestAnimationFrame(() => setShown((last) => ({ ...last, step: Infinity })));
      return () => cancelAnimationFrame(now);
    }
    const start = performance.now();
    const timer = window.setInterval(() => setShown((last) => ({ ...last, step: Math.floor((performance.now() - start) / tick) })), tick);
    return () => window.clearInterval(timer);
  }, [turning, text]);

  return (
    <span className={styles.flaps} data-tone={tone}>
      {letters.map((way, index) => {
        const there = shown.step >= way.length - 1;
        const letter = there ? way[way.length - 1] : way[shown.step];
        // A plain space would leave the tile's last letter on screen in Safari.
        return <i key={index} data-turning={!there || undefined}>{letter === " " ? "\u00a0" : letter}</i>;
      })}
    </span>
  );
}

export type Slot = { patient: string; status: string; tone: "booked" | "open" | "offered" | "quiet" };

/** The 2:30 on the board: 4 tiles for the time, 14 for the patient and 9 for the status. */
export function SlotRow({ slot, time = "2:30" }: { slot: Slot; time?: string }) {
  return (
    <div className={styles.row}>
      <Flaps text={time} length={4} />
      <Flaps text={slot.patient} length={14} />
      <Flaps text={slot.status} length={9} tone={slot.tone} />
    </div>
  );
}
