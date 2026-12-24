"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import type { Scene } from "../../../content/profile";
import styles from "./camera.module.css";
import { Photo, Town } from "./town";

type Shot = { place: Scene; title: string; stamp: string; caption: ReactNode };

/** The same condition as in camera.module.css. Otherwise the four photos stand side by side, ready. */
const moves = "(prefers-reduced-motion: no-preference) and (min-height: 480px)";
/** How far into its share of the scroll each photo is taken. */
const click = .7;

/**
 * The experience section, through his camera. The picture stays on screen while the scroll moves the camera from
 * place to place and takes a photo at each. The shutter and the photos on the film scroll the page too, so the scroll
 * always says where the camera points.
 */
export function Camera({ title, shots }: { title: ReactNode; shots: Shot[] }) {
  const roll = useRef<HTMLDivElement>(null);
  const flash = useRef<HTMLElement>(null);
  const onward = useRef(0);
  const [now, setNow] = useState(0);
  const [moving, setMoving] = useState(false);
  const [seen, setSeen] = useState(() => shots.map(() => false));
  const [taken, setTaken] = useState(() => shots.map(() => false));
  const count = shots.length;

  useEffect(() => {
    const motion = window.matchMedia(moves), box = roll.current!;
    let top = 0, stay = 1, frame = 0, place = -1, done = 0, timer = 0;

    function measure() {
      const { top: start, height } = box.getBoundingClientRect();
      top = start + window.scrollY;
      stay = Math.max(1, height - (box.firstElementChild as HTMLElement).offsetHeight);
      ask();
    }
    function look() {
      frame = 0;
      if (!motion.matches) return;
      const far = (window.scrollY - top) / stay * count, next = Math.min(count - 1, Math.max(0, Math.floor(far)));
      // It comes to life when most of it is on the screen.
      if (next !== place && window.scrollY > top - window.innerHeight * .5) {
        const first = place < 0;
        place = next;
        setNow(next);
        setMoving(!first);
        window.clearTimeout(timer);
        timer = window.setTimeout(() => {
          setMoving(false);
          setSeen((before) => before.map((was, index) => was || index === next));
        }, first ? 0 : 800);
      }
      const shot = Math.min(count, Math.max(0, Math.floor(far + 1 - click)));
      if (shot > done) {
        // Several at once means that the visitor jumped past, so nothing flashes.
        if (shot === done + 1 && far < count) fire();
        done = shot;
        setTaken((before) => before.map((was, index) => was || index < shot));
      }
    }
    function fire() {
      flash.current?.animate([{ opacity: 0 }, { opacity: .9, offset: .12 }, { opacity: 0 }], { duration: 480 });
    }
    function ask() {
      frame ||= requestAnimationFrame(look);
    }

    measure();
    const resized = new ResizeObserver(measure);
    resized.observe(document.body);
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", ask, { passive: true });
    // Whoever scrolls by hand decides where the camera goes.
    const stop = () => window.clearTimeout(onward.current);
    window.addEventListener("wheel", stop, { passive: true });
    window.addEventListener("touchmove", stop, { passive: true });
    motion.addEventListener("change", measure);
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(timer);
      stop();
      resized.disconnect();
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", ask);
      window.removeEventListener("wheel", stop);
      window.removeEventListener("touchmove", stop);
      motion.removeEventListener("change", measure);
    };
  }, [count]);

  /** Scrolls to where the camera points at a place, or has just taken its photo. */
  function scrollTo(index: number, after = false) {
    const box = roll.current!, stay = box.offsetHeight - (box.firstElementChild as HTMLElement).offsetHeight;
    window.scrollTo({ top: box.getBoundingClientRect().top + window.scrollY + stay * (index + (after ? click + .06 : .25)) / count, behavior: "smooth" });
  }

  /** Takes the photo and goes on to the next place. */
  function press() {
    window.clearTimeout(onward.current);
    const next = Math.min(count - 1, now + 1);
    if (taken[now]) return scrollTo(next);
    scrollTo(now, true);
    if (next !== now) onward.current = window.setTimeout(() => scrollTo(next), 1300);
  }

  return (
    <div className={styles.roll} ref={roll} style={{ "--count": count } as CSSProperties}>
      <div className={styles.hold} data-hold="">
        <div className={styles.title}>{title}</div>
        <div className={styles.finder} data-moving={moving || undefined} style={{ "--now": now } as CSSProperties} aria-hidden="true">
          <Town places={shots.map(({ place }) => place)} now={now} seen={seen} taken={taken} />
          <i className={styles.thirds} />
          <i className={styles.focus} />
          <p className={styles.number}>{now + 1} / {count}</p>
          <p className={styles.stamp}>{shots[now].stamp}</p>
          <b className={styles.flash} ref={flash} />
        </div>
        <ol className={styles.captions} role="list">
          {shots.map(({ place, title: name, stamp, caption }, index) => (
            <li key={place} data-now={index === now || undefined}>
              <div className={styles.print}><Photo place={place} index={index} /><p className={styles.stamp} aria-hidden="true">{stamp}</p></div>
              <h3>{name}</h3>
              {caption}
            </li>
          ))}
        </ol>
        <div className={styles.film} role="group" aria-label="Photos on the film">
          {shots.map(({ place, title: name }, index) => (
            <button key={place} type="button" aria-label={name} aria-current={index === now || undefined} data-taken={taken[index] || undefined} onClick={() => { window.clearTimeout(onward.current); scrollTo(index); }}>
              <Photo place={place} index={index} />
            </button>
          ))}
        </div>
        <button type="button" className={styles.shutter} aria-label={taken[now] && now < count - 1 ? "Next photo" : "Take the photo"} onClick={press} />
      </div>
    </div>
  );
}
