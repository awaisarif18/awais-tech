"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import night from "../../night/night.module.css";
import { Ropes, SceneryDrawings, Seats, Stagehand } from "./drawings";
import { cleaned, whole } from "./rehearsals";
import type { StageSet } from "./shop";
import styles from "./theatre.module.css";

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
/** The stage with one rope down. */
const without = (gone: number): StageSet => {
  const swap = <Item,>(list: Item[], item: Item) => list.map((old, rope) => (rope === gone ? item : old));
  const none = [false, false, false];
  return { ...whole, ropes: swap(whole.ropes, false), pieces: swap(whole.pieces, none), coins: swap(whole.coins, none) };
};
const sets = [whole, without(3), cleaned];
const lost = [[0, 0], [125, 375], [250, 750]];

/** The first screen of the Undo case study: a half-open curtain with the title, and a stage where everything hangs on ropes. */
export function FrontStage({ children }: { children: ReactNode }) {
  const [step, setStep] = useState(-1);
  const [asked, setAsked] = useState(false);
  const { at, cut, does, wait } = act[step] ?? start;
  const playing = step >= 0 && step < act.length - 1;
  const done = step === act.length - 1;
  const stage = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!playing) return;
    const timer = window.setTimeout(() => setStep(step + 1), wait);
    return () => window.clearTimeout(timer);
  }, [playing, step, wait]);

  function press() {
    setAsked(true);
    if (done) return setStep(-1);
    setStep(window.matchMedia("(prefers-reduced-motion: reduce)").matches ? act.length - 1 : 0);
    // On phones part of the stage can be below the screen.
    stage.current?.scrollIntoView({ block: "nearest" });
  }

  const [users, rows] = lost[cut];
  return (
    <header>
      <SceneryDrawings />
      <div className={styles.front}>
        <div className={styles.words}>{children}</div>
        <div className={styles.stage} ref={stage}>
          <div aria-hidden="true">
            <svg className={styles.backdrop} viewBox="0 0 800 300" preserveAspectRatio="none"><path d="M0 300V170l90-80 70 50 110-120 120 130 90-70 130 110 80-60 110 90v80z" fill="#1f5260" /><path d="M0 300v-60l140-70 120 60 150-90 170 100 120-50 100 50v60z" fill="#153d48" /></svg>
            <i className={styles.boards} />
            <i className={styles.beam} />
            <Ropes set={sets[cut]} />
            <div className={styles.hand} data-does={does} style={{ "--at": at } as React.CSSProperties}><Stagehand shocked={does === "shocked"} /></div>
            <div className={styles.sign} data-on={done || undefined}><strong>It was only the rehearsal.</strong><span>On the real stage, every rope is still up.</span></div>
            <i className={styles.valance} />
            <i className={styles.curtain} />
          </div>
          <button type="button" className={`${night.button} ${styles.cut}`} onClick={press} disabled={playing}>{done ? "Hang It Back Up" : "Cut the 250 Unused Ropes"}</button>
          <Seats id="empty-seats" />
        </div>
      </div>
      <dl className={styles.tally}>
        <div><dt>users. Each rope is 125 of them</dt><dd>{users ? `−${users}` : "1,000"}</dd></div>
        <div><dt>orders, tied to the users</dt><dd>{rows ? `−${rows}` : "3,000"}</dd></div>
        <div><dt>payments, tied to the orders</dt><dd>{rows ? `−${rows}` : "3,000"}</dd></div>
      </dl>
      <p className="visually-hidden" role="status">{asked && done ? "250 users were removed, and 750 orders and 750 payments fell with them. It was only the rehearsal. On the real stage, nothing changed." : ""}</p>
    </header>
  );
}
