"use client";

import { useRef, useState, type ReactNode } from "react";
import night from "../../night/night.module.css";
import { SceneryDrawings, Seats } from "./drawings";
import { Performance, usePerformance } from "./performance";
import styles from "./theatre.module.css";

const lost = [[0, 0], [125, 375], [250, 750]];

/** The first screen of the Undo case study: a half-open curtain with the title, and a stage where everything hangs on ropes. */
export function FrontStage({ children }: { children: ReactNode }) {
  const show = usePerformance();
  const [asked, setAsked] = useState(false);
  const stage = useRef<HTMLDivElement>(null);

  function press() {
    setAsked(true);
    if (show.done) return show.reset();
    show.play();
    // On phones part of the stage can be below the screen.
    stage.current?.scrollIntoView({ block: "nearest" });
  }

  const [users, rows] = lost[show.cut];
  return (
    <header>
      <SceneryDrawings />
      <div className={styles.front}>
        <div className={styles.words}>{children}</div>
        <div className={styles.stage} ref={stage}>
          <div aria-hidden="true">
            <svg className={styles.backdrop} viewBox="0 0 800 300" preserveAspectRatio="none"><path d="M0 300V170l90-80 70 50 110-120 120 130 90-70 130 110 80-60 110 90v80z" fill="#1f5260" /><path d="M0 300v-60l140-70 120 60 150-90 170 100 120-50 100 50v60z" fill="#153d48" /></svg>
            <i className={styles.boards} />
            <Performance {...show} />
            <i className={styles.valance} />
            <i className={styles.curtain} />
          </div>
          <button type="button" className={`${night.button} ${styles.cut}`} onClick={press} disabled={show.playing}>{show.done ? "Hang It Back Up" : "Cut the 250 Unused Ropes"}</button>
          <Seats id="empty-seats" />
        </div>
      </div>
      <dl className={styles.tally}>
        <div><dt>users. Each rope is 125 of them</dt><dd>{users ? `−${users}` : "1,000"}</dd></div>
        <div><dt>orders, tied to the users</dt><dd>{rows ? `−${rows}` : "3,000"}</dd></div>
        <div><dt>payments, tied to the orders</dt><dd>{rows ? `−${rows}` : "3,000"}</dd></div>
      </dl>
      <p className="visually-hidden" role="status">{asked && show.done ? "250 users were removed, and 750 orders and 750 payments fell with them. It was only the rehearsal. On the real stage, nothing changed." : ""}</p>
    </header>
  );
}
