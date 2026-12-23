import { useEffect, useState } from "react";

/**
 * Plays a short demo one step at a time. It starts finished, because that is also what shows without
 * JavaScript; `play` runs it from the first step. With reduced motion it goes straight to the end.
 */
export function usePlayback(last: number, wait = 1100) {
  const [step, setStep] = useState(last);
  // Screen readers hear the steps only after the visitor started them.
  const [asked, setAsked] = useState(false);

  useEffect(() => {
    if (step >= last) return;
    const timer = window.setTimeout(() => setStep(step + 1), wait);
    return () => window.clearTimeout(timer);
  }, [step, last, wait]);

  function play() {
    setAsked(true);
    setStep(window.matchMedia("(prefers-reduced-motion: reduce)").matches ? last : 0);
  }
  return { step, play, live: asked ? "polite" : "off" } as const;
}
