"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import styles from "./home.module.css";

/**
 * One cancelled appointment finding a new patient, in the order of the case study's demo:
 * a decline, no reply, then a yes. `turn` is whose phone has the open slot, `wait` is in milliseconds.
 */
const steps = [
  { name: "booked", wait: 900, text: "John Miller has the 2:30 on Wednesday." },
  { name: "cancelled", wait: 1300, text: "John cancels. The 2:30 is empty." },
  { name: "offer", turn: 0, wait: 1500, text: "Emily Carter gets the first offer." },
  { name: "no", turn: 0, wait: 1100, text: "Emily can’t make it, so the offer moves on." },
  { name: "offer", turn: 1, wait: 2200, text: "Michael Brooks has five minutes to answer." },
  { name: "silent", turn: 1, wait: 1100, text: "No reply, so the offer moves on." },
  { name: "offer", turn: 2, wait: 1500, text: "Sarah Mitchell is next." },
  { name: "yes", turn: 2, wait: 1000, text: "Sarah says yes." },
  { name: "filled", wait: 0, text: "The 2:30 is filled, and reception gets an email." },
] as const;
const last = steps.length - 1;

const patients = [
  { name: "Emily", answer: "No, sorry", answered: 3 },
  { name: "Michael", answer: "No reply", answered: 5 },
  { name: "Sarah", answer: "Yes!", answered: 7 },
];

/** Plays once when it comes into view. Before that, and without JavaScript, it shows the filled slot. */
export function WaitlistStory() {
  const [step, setStep] = useState(last);
  // Screen readers hear the steps only when the visitor started them.
  const [asked, setAsked] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const playing = step < last;
  const now = steps[step];
  const turn = "turn" in now ? now.turn : undefined;

  useEffect(() => {
    if (!stage.current || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.intersectionRatio < .55) return;
      observer.disconnect();
      setStep(0);
    }, { threshold: .55 });
    observer.observe(stage.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!playing) return;
    const timer = window.setTimeout(() => setStep(step + 1), steps[step].wait);
    return () => window.clearTimeout(timer);
  }, [playing, step]);

  function phoneState(index: number) {
    if (turn === index && now.name === "offer") return "offer";
    if (step >= patients[index].answered) return index === 2 ? "yes" : "no";
    return "dark";
  }

  return (
    <div className={styles.story}>
      <div className={styles.stageSet} ref={stage} aria-hidden="true">
        <div className={styles.day}>
          <p>Wednesday 25 November</p>
          <div className={styles.hour}><span>2:00</span><em>Follow-up</em></div>
          <div className={`${styles.hour} ${styles.slot}`}>
            <span>2:30</span>
            <div data-open={step > 0 && playing || undefined}>
              {step < 2 && <div className={styles.visit} data-falling={step === 1 || undefined}><strong>John Miller</strong> Physiotherapy review</div>}
              {step === last && <div className={`${styles.visit} ${styles.newVisit}`}><strong>Sarah Mitchell</strong> Physiotherapy review</div>}
            </div>
          </div>
          <div className={styles.hour}><span>3:00</span><em>Assessment</em></div>
        </div>
        <div className={styles.phones}>
          {patients.map(({ name, answer }, index) => {
            const state = phoneState(index);
            return (
              <div key={name} className={styles.phone} data-state={state}>
                <div className={styles.screen}>
                  <span className={styles.message}>{state === "offer" ? "just opened. Want it?" : state !== "dark" && answer}</span>
                  {state === "offer" && <i className={styles.countdown} />}
                </div>
                <strong>{name}</strong>
              </div>
            );
          })}
          <b className={styles.token} data-at={turn === undefined ? "planner" : now.name === "yes" ? "leaving" : "phone"} data-shown={step > 0 && playing || undefined} style={{ "--turn": turn ?? 1 } as CSSProperties}>2:30</b>
        </div>
      </div>
      <p className={styles.telling} role="status" aria-live={asked ? "polite" : "off"}>{now.text}</p>
      <button className={styles.button} type="button" onClick={() => { setAsked(true); setStep(playing ? last : 0); }}>
        {playing ? "Skip to the End" : "Cancel the 2:30"}
      </button>
    </div>
  );
}
