"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { buildLog, clockTime } from "../../home/build-times";
import styles from "./port.module.css";

/** One container for each line of the build log, bottom to top. */
const stack = ["Brief", "Plan", "Build", "Checkpoint", "Checks", "Report"].map((name, index) => ({ name, at: buildLog[index].at }));

const limit = (value: number) => Math.min(1, Math.max(0, value));
/** From 0 to 1 while `value` goes from `from` to `to`, slow at both ends. */
const ease = (value: number, from: number, to: number) => {
  const t = limit((value - from) / (to - from));
  return t * t * (3 - 2 * t);
};

/**
 * The night shift: between two steps of the story, the crane takes one container off a truck and puts it on the stack.
 * Without JavaScript or with reduced motion the ship is loaded: all six stand there and the clock says 00:18.
 */
export function NightShift({ sky, ground, children }: { sky: ReactNode; ground: ReactNode; children: ReactNode }) {
  const port = useRef<HTMLDivElement>(null);
  const clock = useRef<HTMLElement>(null);

  useEffect(() => {
    const root = port.current;
    if (!root || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const one = (name: string) => root.querySelector<HTMLElement>(`.${styles[name]}`)!;
    const yard = one("yard"), trolley = one("trolley"), rope = one("rope"), truck = one("truck"), moon = one("moon");
    const boxes = [...root.querySelectorAll<HTMLElement>(`.${styles.box}`)];
    const dawns = [...root.querySelectorAll<HTMLElement>(`.${styles.dawn}`)];
    const legs = [...root.querySelectorAll<HTMLElement>("[data-leg]")];
    let centres: number[] = [], top = 0, bottom = 0, width = 0, height = 0, tall = 0, rest = 0, beam = 0, frame = 0, light = "";

    function measure() {
      const box = root!.getBoundingClientRect();
      top = box.top + window.scrollY;
      bottom = top + box.height;
      width = yard.offsetWidth;
      height = yard.offsetHeight;
      tall = boxes[0].offsetHeight;
      rest = boxes[0].offsetLeft;
      beam = trolley.offsetTop + trolley.offsetHeight;
      centres = legs.map((leg) => {
        const { top: start, height: long } = leg.getBoundingClientRect();
        return start + window.scrollY + long / 2 - window.innerHeight * .4;
      });
      ask();
    }

    function paint() {
      frame = 0;
      const scroll = window.scrollY;
      if (scroll < top - window.innerHeight || scroll > bottom) return;
      const after = centres.findIndex((centre) => centre > scroll);
      const next = after < 0 ? centres.length - 1 : Math.max(1, after);
      // 2.5 is halfway between the third step and the fourth.
      const place = Math.min(stack.length, Math.max(0, next - 1 + (scroll - centres[next - 1]) / (centres[next] - centres[next - 1])));
      const now = Math.min(stack.length - 1, Math.floor(place)), q = limit((place - now - .06) / .86);

      // The truck brings it, the crane lifts it, takes it across and lets it down.
      const arrive = ease(q, 0, .2), up = ease(q, .2, .42), across = ease(q, .42, .7), down = ease(q, .7, 1), gone = ease(q, .46, .72);
      const pick = width * .05, high = beam + height * .05, bed = height * .045;
      const home = (index: number) => height - (index + 1) * tall;
      const away = -width * .75 * (1 - arrive);
      const x = pick + (rest - pick) * across;
      const y = home(0) - bed + (high - home(0) + bed) * up + (home(now) - high) * down;

      boxes.forEach((box, index) => {
        box.style.opacity = index > now || (index === now && q === 0) ? "0" : "1";
        box.style.transform = index === now ? `translate(${(x - rest + (up ? 0 : away)).toFixed(1)}px, ${(y - home(index)).toFixed(1)}px)` : "none";
        box.toggleAttribute("data-landed", index < now || q === 1);
      });
      // While the truck drives in, the empty hook comes back for the next one.
      const back = arrive < 1 ? rest + (pick - rest) * arrive : x;
      const hook = arrive < 1 ? high : y;
      trolley.style.transform = `translateX(${back.toFixed(1)}px)`;
      rope.style.transform = `translateX(${back.toFixed(1)}px) scaleY(${((hook - beam) / height).toFixed(4)})`;
      truck.style.transform = `translateX(${(away - width * .75 * gone).toFixed(1)}px)`;
      truck.style.opacity = place >= stack.length ? "0" : "1";
      moon.style.transform = `translate(${(place * .9).toFixed(2)}vw, ${(place * 1.7).toFixed(2)}svh)`;

      const minutes = now === 0 ? stack[0].at : stack[now - 1].at + (stack[now].at - stack[now - 1].at) * q;
      clock.current!.textContent = clockTime(minutes);
      const first = limit((place - 5) / 1).toFixed(2);
      if (light !== first) {
        light = first;
        for (const dawn of dawns) dawn.style.opacity = first;
      }
      // Bedtime, once the phone has done its part.
      const asleep = place > 2.15 ? "asleep" : "awake";
      if (root!.dataset.house !== asleep) root!.dataset.house = asleep;
    }
    function ask() {
      frame ||= requestAnimationFrame(paint);
    }

    measure();
    const resized = new ResizeObserver(measure);
    resized.observe(root);
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", ask, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      resized.disconnect();
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", ask);
    };
  }, []);

  return (
    <div className={styles.port} ref={port} data-house="asleep">
      <div className={styles.back} aria-hidden="true">{sky}</div>
      <div className={styles.front} aria-hidden="true">
        {ground}
        <div className={styles.yard}>
          <div className={styles.crane}><i /><i /><b /></div>
          <strong className={styles.clock} ref={clock}>{clockTime(stack[stack.length - 1].at)}</strong>
          <i className={styles.rope} />
          <i className={styles.trolley} />
          {stack.map(({ name, at }, index) => (
            <div key={name} className={styles.box} data-landed="" style={{ "--k": index } as CSSProperties}><b>{name}</b><span>{clockTime(at)}</span></div>
          ))}
          <div className={styles.truck}><i /><b /></div>
        </div>
      </div>
      <div className={styles.words}>{children}</div>
    </div>
  );
}
