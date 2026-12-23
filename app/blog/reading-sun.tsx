"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

/** A small sun crosses a ridge at the bottom of the screen as the article is read, and says how long is left. `children` is the ridge. */
export function ReadingSun({ minutes, children }: { minutes: number; children: ReactNode }) {
  const bar = useRef<HTMLDivElement>(null);
  const [progress, setProgress] = useState<number | null>(null);

  useEffect(() => {
    const body = bar.current?.parentElement?.querySelector(".post-body");
    if (!body) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const { top, height } = body.getBoundingClientRect();
      // Read is what has passed the lower part of the screen.
      setProgress(Math.min(1, Math.max(0, (window.innerHeight * .75 - top) / height)));
    };
    const ask = () => { frame ||= requestAnimationFrame(update); };
    ask();
    window.addEventListener("scroll", ask, { passive: true });
    window.addEventListener("resize", ask);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", ask);
      window.removeEventListener("resize", ask);
    };
  }, []);

  const left = Math.ceil(minutes * (1 - (progress ?? 0)));
  return (
    <div className="reading-sun" ref={bar} data-ready={progress !== null || undefined} style={{ "--read": (progress ?? 0).toFixed(3) } as CSSProperties} aria-hidden="true">
      <i />
      {children}
      <span>{left ? `${left} min left` : "Finished"}</span>
    </div>
  );
}
