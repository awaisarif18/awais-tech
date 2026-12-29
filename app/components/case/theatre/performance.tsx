"use client";

import { useEffect, useState, type CSSProperties } from "react";
import { Ropes, Stagehand } from "./drawings";
import { cleaned, whole } from "./rehearsals";
import type { StageSet } from "./shop";
import styles from "./stage.module.css";

type Moment = { at: number; cut: number; does?: "walks" | "cuts" | "shocked"; wait: number };

/** The stagehand walks to the two idle ropes and cuts them. `at` is the rope he stands on, `cut` how many are down. */
const act: Moment[] = [
  { at: 3, cut: 0, does: "walks", wait: 1000 },
  { at: 3, cut: 0, does: "cuts", wait: 420 },
  { at: 3, cut: 1, wait: 650 },
  { at: 7, cut: 1, does: "walks", wait: 1500 },
  { at: 7, cut: 1, does: "cuts", wait: 420 },
  { at: 7, cut: 2, does: "shocked", wait: 0 },
];
const start: Moment = { at: 1, cut: 0, wait: 0 };
const last = act.length - 1;

/** The stage with one rope down. */
const without = (gone: number): StageSet => {
  const swap = <Item,>(list: Item[], item: Item) => list.map((old, rope) => (rope === gone ? item : old));
  const none = [false, false, false];
  return { ...whole, ropes: swap(whole.ropes, false), pieces: swap(whole.pieces, none), coins: swap(whole.coins, none) };
};
const sets = [whole, without(3), cleaned];

/** Runs the act. It begins before the first moment, or `finished`, which is also what shows without JavaScript. */
export function usePerformance(finished = false) {
  const [step, setStep] = useState(finished ? last : -1);
  const moment = act[step] ?? start;
  const playing = step >= 0 && step < last;

  useEffect(() => {
    if (!playing) return;
    const timer = window.setTimeout(() => setStep(step + 1), moment.wait);
    return () => window.clearTimeout(timer);
  }, [playing, step, moment.wait]);

  return {
    ...moment, playing, done: step === last,
    /** With reduced motion it goes straight to the end. */
    play: () => setStep(window.matchMedia("(prefers-reduced-motion: reduce)").matches ? last : 0),
    reset: () => setStep(-1),
    finish: () => setStep(last),
  };
}

/** The ropes, the stagehand on his beam, and the sign that comes down after the last rope. */
export function Performance({ at, cut, does, done }: Pick<ReturnType<typeof usePerformance>, "at" | "cut" | "does" | "done">) {
  return (
    <>
      <i className={styles.beam} />
      <Ropes set={sets[cut]} />
      <div className={styles.hand} data-does={does} style={{ "--at": at } as CSSProperties}><Stagehand shocked={does === "shocked"} /></div>
      <div className={styles.sign} data-on={done || undefined}><strong>It was only the rehearsal.</strong><span>On the real stage, every rope is still up.</span></div>
    </>
  );
}
