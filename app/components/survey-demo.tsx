"use client";

import { ArrowUpRight, Check, FileSpreadsheet, Play } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { NoiseBackground } from "./aceternity/noise-background";
import { responses } from "./survey-demo-data";
import { SurveyResults } from "./survey-demo-results";
import styles from "./survey-demo.module.css";

const steps = ["Read Responses", "Group Themes", "Score Sentiment"];

export function SurveyDemo({ liveUrl }: { liveUrl: string }) {
  const [step, setStep] = useState(-1);
  const reducedMotion = useReducedMotion();
  const ready = step === steps.length;
  const running = step >= 0 && !ready;
  const introHeading = useRef<HTMLHeadingElement>(null);
  const resultHeading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (!running) return;
    const timer = window.setTimeout(() => setStep(step + 1), 440);
    return () => window.clearTimeout(timer);
  }, [running, step]);

  useEffect(() => {
    if (ready) resultHeading.current?.focus({ preventScroll: true });
  }, [ready]);

  return (
    <section className={styles.demo} id="survey-demo" aria-labelledby="survey-demo-title">
      <header className={styles.intro}>
        <h2 id="survey-demo-title" ref={introHeading} tabIndex={-1}>Try the Survey Walkthrough</h2>
        <p>Explore {responses.length} fictional responses about a lemon soda. See which themes surface and check the original words behind a tag.</p>
      </header>
      <div className={styles.frame}>
        <div className={styles.toolbar}>
          <span><FileSpreadsheet size={18} aria-hidden="true" /> Sample Beverage Survey</span>
          <span className={styles.toolbarNote}>Simulated Analysis</span>
        </div>
        {ready ? (
          <motion.div initial={reducedMotion ? false : { opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: reducedMotion ? 0 : .2 }}>
            <SurveyResults headingRef={resultHeading} />
          </motion.div>
        ) : (
          <div className={styles.start}>
            <div className={styles.sample}>
              <h3>What Stood Out About the Drink?</h3>
              <blockquote>{responses[0].text}</blockquote>
              <details className={styles.details}>
                <summary>View Sample Responses</summary>
                <ol>{responses.map((row) => <li key={row.id}>{row.text}</li>)}</ol>
              </details>
            </div>
            <div className={styles.run}>
              <ol className={styles.steps} aria-label="Sample analysis steps">
                {steps.map((label, index) => (
                  <li key={label} aria-current={index === step ? "step" : undefined} data-complete={index < step}>
                    <span aria-hidden="true">{index < step ? <Check size={14} /> : index + 1}</span>{label}
                  </li>
                ))}
              </ol>
              <button type="button" className="action action--primary" disabled={running} onClick={() => setStep(reducedMotion ? steps.length : 0)}>
                <NoiseBackground primary /><Play size={15} aria-hidden="true" />{running ? "Running Sample" : "Run Sample Analysis"}
              </button>
              <span className="visually-hidden" role="status">{running ? steps[step] : ""}</span>
            </div>
          </div>
        )}
        <div className={styles.foot}>
          <p>Use the live app to analyze your own CSV or Excel file.</p>
          <a href={liveUrl} target="_blank" rel="noreferrer">Open Live App <ArrowUpRight size={16} aria-hidden="true" /></a>
          {ready && <button type="button" onClick={() => { setStep(-1); introHeading.current?.focus(); }}>Reset Sample</button>}
        </div>
      </div>
    </section>
  );
}
