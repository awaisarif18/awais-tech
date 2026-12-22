"use client";

import { useEffect, useRef } from "react";
import styles from "./home.module.css";
import { skies, startNight } from "./night";

/** The sky behind the page and the small clock. The scenes themselves are ordinary HTML without any of this. */
export function NightSky() {
  const sky = useRef<HTMLDivElement>(null);
  const clock = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    if (!sky.current?.parentElement || !clock.current) return;
    return startNight(sky.current.parentElement, sky.current, clock.current);
  }, []);

  return (
    <>
      <div className={styles.sky} ref={sky} aria-hidden="true">
        {Object.keys(skies).map((name) => <i key={name} data-layer={name} />)}
        <canvas />
      </div>
      <p className={styles.clock} ref={clock} aria-hidden="true">5:12 pm</p>
    </>
  );
}
