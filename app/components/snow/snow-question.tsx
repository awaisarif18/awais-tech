"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import styles from "./snow.module.css";

export type Choice = "allowed" | "declined";
type Props = {
  /** Barfi stands here now: the snow sinks out of the way until he has gone. */
  waiting: boolean;
  /** Opened with the button in the footer. */
  byHand: boolean;
  onAnswer: (choice: Choice) => void;
  /** The ending has played. */
  onGone: () => void;
};

/** How long the endings in snow.module.css take, with the snow sliding away. */
const endings: Record<Choice, number> = { allowed: 3000, declined: 3600 };

/** Read past once, it stays low on the next pages too. */
let passed = false;

/** A fixed scatter from 0 to 1, so that drawing twice gives the same picture. */
const scatter = (index: number, seed: number) => Math.abs(Math.sin(index * 12.9898 + seed * 78.233) * 43758.5453) % 1;

/** Bootprints across the snow, left foot and right foot, as many as fit. */
function Prints({ width }: { width: number }) {
  const gap = width < 600 ? 44 : 58, count = Math.floor((width - 30) / gap);
  return (
    <svg className={styles.prints} viewBox={`0 0 ${width} 72`} width={width} height="72" aria-hidden="true">
      {Array.from({ length: count }, (_, index) => {
        const x = 30 + index * gap, right = index % 2, side = right ? 1 : -1, y = right ? 55 : 34;
        return (
          <g key={index} style={{ "--at": index / count, "--mix": scatter(index, 3).toFixed(3) } as CSSProperties}>
            <g className={styles.print} transform={`translate(${x} ${y}) rotate(${90 + side * 7}) scale(${side} 1)`}>
              <path className={styles.sole} d="M-5.5 -15C-1 -19 6 -17 7 -9C7.6 -4 5 -1 4.6 3L-5 3C-5 -2 -8 -5 -8 -9C-8 -12 -7 -14 -5.5 -15ZM-4.8 6L4.6 6C5.6 12 4 16 0 16C-4 16 -5.6 12 -4.8 6Z" />
              <path className={styles.tread} d="M-5 -10.5H4.5V-8.5H-5.5ZM-5 -5.5H4V-3.5H-4.5ZM-3.5 9H3.5V11H-3.5Z" />
            </g>
            <text className={styles.number} x={x} y={y - 13}>{index + 1}</text>
          </g>
        );
      })}
    </svg>
  );
}

/** Fresh snow, for a no. It falls behind the drift. */
const Snowfall = () => (
  <div className={styles.snowfall} aria-hidden="true">
    {Array.from({ length: 80 }, (_, index) => (
      <i key={index} style={{ "--x": scatter(index, 1).toFixed(3), "--size": (.6 + scatter(index, 2)).toFixed(2), "--delay": scatter(index, 4).toFixed(3), "--drift": (scatter(index, 5) - .5).toFixed(3) } as CSSProperties} />
    ))}
  </div>
);

/**
 * The question about analytics, as footprints in the snow. A yes counts them, a no covers them with fresh snow.
 * Someone who reads on without answering keeps a low edge of snow with the question on it.
 */
export function SnowQuestion({ waiting, byHand, onAnswer, onGone }: Props) {
  const drift = useRef<HTMLElement>(null);
  const [width, setWidth] = useState(() => document.documentElement.clientWidth);
  const [risen, setRisen] = useState(false);
  const [low, setLow] = useState(() => passed && !byHand);
  const [answer, setAnswer] = useState<Choice | null>(null);
  const up = risen && !waiting;
  // After Barfi it comes back low if it was read past before.
  const [waited, setWaited] = useState(waiting);
  if (waited !== waiting) {
    setWaited(waiting);
    if (waiting && passed) setLow(true);
  }

  // It starts below the screen, so the first thing it does is rise.
  useEffect(() => {
    const frame = requestAnimationFrame(() => setRisen(true));
    const measure = () => setWidth(document.documentElement.clientWidth);
    window.addEventListener("resize", measure);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", measure);
    };
  }, []);

  // Opened in the footer: the keyboard goes along. It can't while the snow is still hidden.
  useEffect(() => {
    if (byHand && risen) drift.current?.focus({ preventScroll: true });
  }, [byHand, risen]);

  // Read on for most of a screen, and it sinks to its low edge.
  useEffect(() => {
    if (!up || low || byHand || answer) return;
    const start = window.scrollY;
    const sink = () => {
      if (Math.abs(window.scrollY - start) < window.innerHeight * .7 || drift.current?.contains(document.activeElement)) return;
      passed = true;
      setLow(true);
    };
    window.addEventListener("scroll", sink, { passive: true });
    return () => window.removeEventListener("scroll", sink);
  }, [up, low, byHand, answer]);

  useEffect(() => {
    if (!answer) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timer = window.setTimeout(onGone, still ? 0 : endings[answer]);
    return () => window.clearTimeout(timer);
  }, [answer, onGone]);

  function reply(choice: Choice) {
    if (answer) return;
    setAnswer(choice);
    onAnswer(choice);
  }

  return (
    <>
      {answer === "declined" && <Snowfall />}
      <aside
        className={styles.drift}
        aria-label="Analytics preferences"
        tabIndex={-1}
        ref={drift}
        inert={!up || answer !== null}
        data-up={up || undefined}
        data-low={(low && !answer) || undefined}
        data-answer={answer ?? undefined}
      >
        <svg className={styles.edge} viewBox="0 0 1200 48" preserveAspectRatio="none" aria-hidden="true">
          <path fill="#b7cadb" d="M0 22C160 0 300 6 440 20S760 32 900 12S1120 2 1200 14V48H0Z" />
          <path fill="#e9eff6" d="M0 34C140 14 270 16 410 30S690 40 830 26S1090 18 1200 32V48H0Z" />
        </svg>
        <div className={styles.snow}>
          <Prints width={width} />
          <div className={styles.words}>
            <p className={styles.question}>May I count your footprints?</p>
            <p>Google Analytics uses cookies to show me visits and clicks. This site also counts how often each post is read. Nothing runs until you say yes.</p>
          </div>
          <div className={styles.answers}>
            <button type="button" onClick={() => reply("allowed")}>Yes, count them</button>
            <button type="button" onClick={() => reply("declined")}>No, cover them</button>
          </div>
        </div>
        {low && !answer && <button type="button" className={styles.raise} aria-label="Answer the question about analytics" onClick={() => setLow(false)} />}
      </aside>
    </>
  );
}
