"use client";

import { useEffect, useRef, type FocusEvent, type ReactNode } from "react";

/**
 * Lets the sun rise with the scroll: gives its section --p, from 0 when the picture (its first child) stops at the top
 * of the screen to 1 when it moves on. Without this, --p is missing and the sun is up.
 */
export function Rise({ children, className, labelledBy }: { children: ReactNode; className: string; labelledBy: string }) {
  const scene = useRef<HTMLElement>(null);
  const day = useRef(0);

  useEffect(() => {
    const section = scene.current;
    const picture = section?.firstElementChild as HTMLElement | null | undefined;
    if (!section || !picture) return;
    let start = 0, stay = 0, frame = 0;

    function measure() {
      const { top, height } = section!.getBoundingClientRect();
      // A picture with more words than fit on the screen stops when its lower edge arrives, so the mountains are in view.
      const over = Math.min(0, parseFloat(getComputedStyle(picture!).minHeight) - picture!.offsetHeight);
      picture!.style.top = `${over}px`;
      start = top + window.scrollY - over;
      stay = height - picture!.offsetHeight;
      day.current = start + stay;
      ask();
    }
    function paint() {
      frame = 0;
      // Nothing to scroll through: reduced motion, or an old browser. The sun stays up.
      if (stay < 2) return section!.style.removeProperty("--p");
      const p = Math.min(1, Math.max(0, (window.scrollY - start) / stay)).toFixed(3);
      if (section!.style.getPropertyValue("--p") !== p) section!.style.setProperty("--p", p);
    }
    function ask() {
      frame ||= requestAnimationFrame(paint);
    }

    measure();
    const resized = new ResizeObserver(measure);
    resized.observe(document.body);
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", ask, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      resized.disconnect();
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", ask);
    };
  }, []);

  /** The words come with the daylight, so reaching the button with the Tab key brings the daylight. */
  function wakeUp(event: FocusEvent) {
    const p = scene.current?.style.getPropertyValue("--p");
    if (p && Number(p) < .9 && event.target.matches(":focus-visible")) window.scrollTo({ top: day.current });
  }

  return <section className={className} ref={scene} data-sunrise="" aria-labelledby={labelledBy} onFocus={wakeUp}>{children}</section>;
}
