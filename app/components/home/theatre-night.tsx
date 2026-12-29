"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { SceneryDrawings, Seats } from "../case/theatre/drawings";
import { Performance, usePerformance } from "../case/theatre/performance";
import home from "./home.module.css";
import styles from "./theatre.module.css";

const telling = [
  "An AI agent asks to clear away 250 inactive users.",
  "The first rope goes, and so does everything tied to it.",
  "The 250 users would have taken 1,500 other rows with them.",
];

/**
 * A small theatre in the dark valley. The curtain opens when it comes into view, and the stagehand cuts the ropes.
 * Before that, and without JavaScript, the act is over and the curtain open.
 */
export function TheatreNight({ children }: { children: ReactNode }) {
  const show = usePerformance(true);
  const [closed, setClosed] = useState(false);
  // Screen readers hear the steps only when the visitor started them.
  const [asked, setAsked] = useState(false);
  const house = useRef<HTMLDivElement>(null);
  const { play, reset } = show;
  const begin = useRef({ play, reset });

  useEffect(() => {
    if (!house.current || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let timer = 0;
    const observer = new IntersectionObserver(([entry]) => {
      // Still out of sight: close the curtain, and hang everything up behind it.
      if (!entry.isIntersecting) { setClosed(true); return begin.current.reset(); }
      if (entry.intersectionRatio < .6) return;
      observer.disconnect();
      setClosed(false);
      timer = window.setTimeout(() => begin.current.play(), 900);
    }, { threshold: [0, .6] });
    observer.observe(house.current);
    return () => { observer.disconnect(); window.clearTimeout(timer); };
  }, []);

  return (
    <>
      <SceneryDrawings />
      <div className={styles.house} ref={house} data-closed={closed || undefined} aria-hidden="true">
        <p className={styles.board}><span>Tonight</span> Dress rehearsal</p>
        <div className={styles.arch}>
          <div className={styles.stage}>
            <svg className={styles.backdrop} viewBox="0 0 1200 300" preserveAspectRatio="none"><path d="M0 300V190l130-90 100 60 160-140 170 150 130-80 180 120 130-70 200 110v50z" fill="#1f5260" /><path d="M0 300v-60l200-70 180 60 220-90 250 100 180-50 170 50v60z" fill="#153d48" /></svg>
            <i className={styles.floor} />
            <Performance {...show} />
            <i className={styles.curtain} />
            <i className={styles.curtain} />
          </div>
        </div>
        <Seats id="valley-seats" />
      </div>
      <div className={styles.words}>
        {children}
        <div>
          <p className={styles.telling} role="status" aria-live={asked ? "polite" : "off"}>{telling[show.cut]}</p>
          <button className={home.button} type="button" onClick={() => { setAsked(true); if (show.playing) show.finish(); else play(); }}>{show.playing ? "Skip to the End" : "Cut the Ropes Again"}</button>
        </div>
      </div>
    </>
  );
}
