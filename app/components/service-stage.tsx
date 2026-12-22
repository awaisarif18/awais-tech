"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

/**
 * Plays a service demo once, when half of it is on screen, then keeps the finished picture.
 * The finished picture is also what shows without JavaScript, with reduced motion, and when the
 * card is already on screen as the page loads.
 */
export function ServiceStage({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [demo, setDemo] = useState<"finished" | "waiting" | "playing">("finished");

  useEffect(() => {
    if (!ref.current) return;
    let first = true;
    const observer = new IntersectionObserver(([entry]) => {
      if (first && !entry.isIntersecting) setDemo("waiting");
      else if (first) observer.disconnect();
      else if (entry.intersectionRatio >= .5) {
        setDemo("playing");
        observer.disconnect();
      }
      first = false;
    }, { threshold: [0, .5] });
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);

  return <div className="service-stage" data-demo={demo} ref={ref} aria-hidden="true">{children}</div>;
}
