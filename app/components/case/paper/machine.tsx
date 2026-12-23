"use client";

import { useEffect, useRef, type ReactNode } from "react";

/**
 * Runs the machine: each part marked data-works gets --p, which goes from 0 when the part comes into view to 1 when
 * it is in the middle of the screen. Without this, --p is missing and every part shows its finished work.
 */
export function Machine({ children, className }: { children: ReactNode; className: string }) {
  const machine = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!machine.current || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const parts = [...machine.current.querySelectorAll<HTMLElement>("[data-works]")];
    const near = new Set<HTMLElement>();
    let frame = 0;

    const paint = () => {
      frame = 0;
      const screen = window.innerHeight;
      for (const part of near) {
        const { top, height } = part.getBoundingClientRect();
        const start = screen * .92, end = Math.max(screen * .5 - height / 2, screen * .1);
        const p = Math.min(1, Math.max(0, (start - top) / (start - end))).toFixed(3);
        if (part.style.getPropertyValue("--p") !== p) part.style.setProperty("--p", p);
      }
    };
    const ask = () => { frame ||= requestAnimationFrame(paint); };
    // Only the parts close to the screen are worked on.
    const watcher = new IntersectionObserver((entries) => {
      for (const { target, isIntersecting } of entries) near[isIntersecting ? "add" : "delete"](target as HTMLElement);
      ask();
    }, { rootMargin: "40% 0px" });
    for (const part of parts) {
      // A part below the screen waits, so its finished work isn't seen first.
      if (part.getBoundingClientRect().top > window.innerHeight) part.style.setProperty("--p", "0");
      watcher.observe(part);
    }
    window.addEventListener("scroll", ask, { passive: true });
    window.addEventListener("resize", ask);
    return () => {
      cancelAnimationFrame(frame);
      watcher.disconnect();
      window.removeEventListener("scroll", ask);
      window.removeEventListener("resize", ask);
    };
  }, []);

  return <div className={className} ref={machine}>{children}</div>;
}
