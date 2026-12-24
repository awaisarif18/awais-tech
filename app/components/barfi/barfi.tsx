"use client";

import { useEffect, useRef, useState } from "react";
import { appointmentUrl } from "../../content/profile";
import type { Place } from "../nav/horizons";
import { asks, wordFields } from "./asks";
import styles from "./barfi.module.css";
import { Head, Neck } from "./drawing";
import { outfits } from "./outfits";

/** Where he stands: out of sight, only the horns in view, looking round the edge, and here. */
const spots = { away: "translateX(-190%) rotate(40deg)", horns: "translateX(-119%) rotate(34deg)", eyes: "translateX(-46%) rotate(17deg)", here: "translateX(0) rotate(4deg)" };
const spring = "cubic-bezier(.3, 1.45, .5, 1)";
const hidden = "translateX(calc(-100% - 40px))";
/** However fast someone reads on, he stays this long, so there is time to read the invitation. */
const stay = 7000;
/** The same when the page's own booking button comes into view: long enough to be seen, and then he makes way. */
const shortStay = 4000;

type Props = {
  place: Place;
  /** Called by hand (?barfi in the address): he stays until he gets an answer. */
  called: boolean;
  /** He stands here with the invitation. */
  onArrive: () => void;
  /** The visitor booked or said no. */
  onAnswer: () => void;
  onGone: () => void;
};

/** The lower edge of the bites: rows of teeth, deepest under his mouth. */
function bites(card: HTMLElement, depth: number) {
  const { offsetWidth: width, offsetHeight: height } = card;
  const edge = Array.from({ length: 41 }, (_, index) => {
    const x = index / 40, tooth = Math.abs(Math.sin(x * Math.PI * 5)) * 13, mouth = Math.max(0, 1 - Math.abs(x - .36) * 2.4) * 16;
    return `${(x * width).toFixed(1)}px ${(depth + tooth + mouth).toFixed(1)}px`;
  });
  return `polygon(${edge.join()}, ${width}px ${height}px, 0 ${height}px)`;
}

/**
 * Barfi the markhor. First only his horns come in from the side, then he checks that you are there, and then he brings
 * an invitation to book a call. Told no, he eats it. barfi-visit.tsx decides when he comes.
 */
export function Barfi({ place, called, onArrive, onAnswer, onGone }: Props) {
  const { hello, line, wears } = outfits[place];
  const visit = useRef<HTMLElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const answer = useRef<(kind: "no" | "yes") => void>(undefined);
  const poke = useRef<() => void>(undefined);
  const [poked, setPoked] = useState(false);
  const events = useRef({ onArrive, onAnswer, onGone });
  useEffect(() => { events.current = { onArrive, onAnswer, onGone }; });

  useEffect(() => {
    const root = visit.current!, paper = card.current!;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const all = (name: string) => [...root.querySelectorAll<HTMLElement>(`.${name}`)];
    const [goats, lids, ears, eyes, jaws] = [styles.goat, styles.lid, styles.ear, styles.look, styles.jaw].map(all);
    let act = 0, stage: "coming" | "here" | "leaving" = "coming", timers: number[] = [], since = 0, start = 0, inTheWay = false;

    /** Waits, and answers whether this act is still on. A new act ends the one before. */
    const wait = (now: number, ms: number) => new Promise<boolean>((done) => timers.push(window.setTimeout(() => done(now === act), ms)));
    function move(parts: HTMLElement[], to: string, duration: number, easing: string) {
      const from = getComputedStyle(parts[0]).transform;
      for (const part of parts) {
        part.getAnimations().forEach((animation) => animation.cancel());
        part.style.transform = to;
        if (!still) part.animate([{ transform: from }, { transform: to }], { duration, easing });
      }
    }
    const play = (parts: HTMLElement[], frames: string[], options: KeyframeAnimationOptions) => {
      if (!still) parts.forEach((part) => part.animate(frames.map((transform) => ({ transform })), options));
    };
    const blink = () => play(lids, ["scaleY(0)", "scaleY(1)", "scaleY(0)"], { duration: 210 });
    const flick = () => play(ears, ["rotate(0)", "rotate(20deg)", "rotate(-10deg)", "rotate(0)"], { duration: 380 });
    const look = (x: number, y: number) => eyes.forEach((eye) => { eye.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`; });
    function chew(times: number) {
      play(goats, [0, -5, 3, 0].map((y) => `translateY(${y}px) ${spots.here}`), { duration: 260, iterations: times });
      play(jaws, ["translate(0, 0)", "translate(4px, 11px)", "translate(-3px, 3px)", "translate(0, 0)"], { duration: 260, iterations: times });
    }

    async function arrive() {
      const now = ++act;
      goats.forEach((goat) => { goat.style.transform = spots.away; });
      paper.style.transform = hidden;
      if (!still) {
        move(goats, spots.horns, 700, spring);
        if (!await wait(now, 750)) return;
        look(5, 0);
        move(goats, spots.eyes, 480, spring);
        if (!await wait(now, 420)) return;
        blink(); flick();
        if (!await wait(now, 520)) return;
        move(goats, spots.horns, 240, "ease-in");
        if (!await wait(now, 280)) return;
        look(0, 0);
      }
      stage = "here";
      since = performance.now();
      if (inTheWay) makeWay();
      start = window.scrollY;
      events.current.onArrive();
      paper.inert = false;
      move(goats, spots.here, 720, spring);
      move([paper], "translateX(0)", 720, "cubic-bezier(.3, 1.25, .5, 1)");
      if (still || !await wait(now, 900)) return;
      flick();
      while (await wait(now, 2600 + Math.random() * 2200)) blink();
    }

    async function leave(now: number) {
      move(goats, spots.away, 700, "cubic-bezier(.5, 0, .8, .4)");
      if (still || await wait(now, 700)) events.current.onGone();
    }

    async function eat() {
      const now = ++act, height = paper.offsetHeight;
      stage = "leaving";
      paper.inert = true;
      if (!still) {
        look(0, 4);
        for (const part of [.3, .62, .9]) {
          chew(2);
          paper.style.clipPath = bites(paper, height * part);
          move([paper], `translateY(${-height * part}px)`, 200, "ease-out");
          if (!await wait(now, 620)) return;
        }
        paper.style.visibility = "hidden";
        look(0, 0);
        chew(3);
        if (!await wait(now, 900)) return;
        blink();
        if (!await wait(now, 420)) return;
      }
      leave(now);
    }

    /** Leaves without a fuss and takes the invitation along. */
    function withdraw() {
      if (stage === "leaving") return;
      stage = "leaving";
      paper.inert = true;
      move([paper], hidden, 600, "cubic-bezier(.5, 0, .8, .4)");
      leave(++act);
    }

    /** The page asks for itself now. Once on his way he still arrives, because a glimpse of him would only confuse. */
    function makeWay() {
      inTheWay = true;
      if (stage === "here") timers.push(window.setTimeout(withdraw, Math.max(0, since + shortStay - performance.now())));
    }

    answer.current = (kind) => {
      events.current.onAnswer();
      if (kind === "no") return void eat();
      play(goats, [0, 7, -3, 6, 0].map((angle) => `${spots.here} rotate(${angle}deg)`), { duration: 700 });
      const now = act;
      timers.push(window.setTimeout(() => { if (now === act) withdraw(); }, 1200));
    };
    poke.current = () => {
      if (stage !== "here") return;
      blink(); flick();
      setPoked(true);
    };

    // He goes when the page's own booking button or form comes into view, when you start to type, or when you have read on
    // without him for a while.
    const shown = new IntersectionObserver((entries) => { if (!called && entries.some((entry) => entry.isIntersecting)) makeWay(); });
    document.querySelectorAll(asks).forEach((part) => {
      const { top, bottom } = part.getBoundingClientRect();
      // Not the one that was there before him, at the top of the homepage.
      if (!root.contains(part) && (bottom < 0 || top > window.innerHeight)) shown.observe(part);
    });
    const listening = new AbortController(), options = { signal: listening.signal, passive: true };
    window.addEventListener("scroll", () => { if (!called && stage === "here" && performance.now() - since > stay && Math.abs(window.scrollY - start) > window.innerHeight) withdraw(); }, options);
    document.addEventListener("focusin", (event) => { if ((event.target as Element).matches(wordFields)) withdraw(); }, options);
    root.addEventListener("keydown", (event) => { if (event.key === "Escape" && stage === "here") answer.current?.("no"); }, options);
    window.addEventListener("pointermove", (event) => {
      if (stage !== "here" || event.pointerType !== "mouse") return;
      const { left, width, top, height } = goats[0].getBoundingClientRect();
      const x = event.clientX - left - width / 2, y = event.clientY - top - height * .55, far = Math.hypot(x, y) || 1, reach = Math.min(4.5, far / 30);
      look(x / far * reach, y / far * reach * .7);
    }, options);

    paper.inert = true;
    arrive();
    return () => {
      act++;
      timers.forEach(window.clearTimeout);
      timers = [];
      shown.disconnect();
      listening.abort();
    };
  }, [called]);

  return (
    <aside className={styles.visit} aria-label="An invitation from Barfi the markhor" ref={visit}>
      <div className={styles.body}>
        <div className={`${styles.goat} ${styles.neck}`}><Neck /></div>
        <div className={`${styles.goat} ${styles.head}`} onClick={() => poke.current?.()}><Head outfit={wears} /></div>
        <div className={styles.card} ref={card}>
          <p>{poked ? <><strong>That is my nose.</strong> The button is a bit lower.</> : <><strong>{hello}</strong> {line}</>}</p>
          <a href={appointmentUrl} onClick={() => answer.current?.("yes")}>Book a Discovery Call</a>
          <button type="button" onClick={() => answer.current?.("no")}>Not now</button>
        </div>
      </div>
    </aside>
  );
}
