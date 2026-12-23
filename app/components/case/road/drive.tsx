"use client";

import { useEffect, useRef, type ReactNode } from "react";
import styles from "./road.module.css";
import type { Stop } from "./highway";

type Props = {
  /** The road's height at even distances, from 0 to 1. */
  road: number[];
  stops: Stop[];
  /** Where each stop stands along the road, from 0 to 1. */
  places: number[];
  scenery: ReactNode;
  front: ReactNode;
  truck: ReactNode;
  children: ReactNode;
};

const limit = (value: number, low = 0, high = 1) => Math.min(high, Math.max(low, value));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** Drives the truck: each step's words are in the middle of the sky when the truck reaches that step's milestone. */
export function Drive({ road, stops, places, scenery, front, truck, children }: Props) {
  const scene = useRef<HTMLDivElement>(null);
  const altitude = useRef<HTMLElement>(null);
  const town = useRef<HTMLElement>(null);

  useEffect(() => {
    const root = scene.current;
    if (!root || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const find = <T extends Element = HTMLElement>(name: string) => [...root.querySelectorAll<T>(`.${styles[name]}`)];
    const [land] = find("land"), [far] = find("far"), [near] = find("near"), [rider] = find("rider"), [gauge] = find("gauge"), [stars] = find("stars");
    const [body] = find<SVGElement>("truck");
    const wheels = find<SVGElement>("wheel");
    const dark = find("dark"), high = find("high");
    let sky = "";
    const legs = [...root.querySelectorAll<HTMLElement>("[data-leg]")];
    let centres: number[] = [], width = 0, height = 0, screen = 0, farWidth = 0, nearWidth = 0, top = 0, bottom = 0, frame = 0;

    function measure() {
      screen = window.innerWidth;
      width = land.offsetWidth;
      height = land.offsetHeight;
      farWidth = far.offsetWidth;
      nearWidth = near.offsetWidth;
      const box = root!.getBoundingClientRect();
      top = box.top + window.scrollY;
      bottom = top + box.height;
      centres = legs.map((leg) => {
        const { top: start, height: tall } = leg.getBoundingClientRect();
        return start + window.scrollY + tall / 2 - window.innerHeight * .36;
      });
      ask();
    }

    function paint() {
      frame = 0;
      const scroll = window.scrollY;
      if (scroll < top - window.innerHeight * 1.5 || scroll > bottom) return;
      const after = centres.findIndex((centre) => centre > scroll);
      const next = after < 0 ? centres.length - 1 : after;
      const from = Math.max(0, next - 1);
      // Before the first stop the truck is still on its way there.
      const t = next === 0 ? limit(1 + (scroll - centres[0]) / window.innerHeight) : after < 0 ? 1 : (scroll - centres[from]) / (centres[next] - centres[from]);
      const x = next === 0 ? mix(places[0] - .02, places[0], t) : mix(places[from], places[next], t);
      const nose = Math.min(screen * .34, 560);
      const at = x * (road.length - 1), index = Math.floor(at);
      const up = mix(road[index], road[index + 1] ?? road[index], at - index) * height;
      const slope = ((road[Math.min(road.length - 1, index + 3)] - road[Math.max(0, index - 2)]) * height) / (5 * width / (road.length - 1));
      const trip = limit((x - places[0]) / (places[places.length - 1] - places[0]));
      // Full in Islamabad, nearly empty at Sost, then full again.
      const pump = places[places.length - 2];
      const fuel = x < pump ? mix(1, .07, limit((x - places[0]) / (pump - places[0]))) : limit(.07 + (x - pump) * 60);

      // Set on each part itself: a value on the whole scene would make the browser look at every part of it on every frame.
      land.style.transform = `translateX(${(nose - x * width).toFixed(1)}px)`;
      far.style.transform = `translate(${(trip * (screen - farWidth)).toFixed(1)}px, ${((1 - trip) * window.innerHeight * .05).toFixed(1)}px)`;
      near.style.transform = `translateX(${(trip * (screen - nearWidth)).toFixed(1)}px)`;
      rider.style.transform = `translateY(${(-up).toFixed(1)}px)`;
      body.style.transform = `rotate(${(-Math.atan(slope) * 57.3).toFixed(2)}deg)`;
      for (const wheel of wheels) wheel.style.transform = `rotate(${(x * width * 2.4).toFixed(0)}deg)`;
      gauge.style.setProperty("--fuel", fuel.toFixed(2));
      // The sky changes slowly, so it is only painted again when there is something to see.
      const night = limit(trip * 3.2).toFixed(2), dawn = limit((trip - .78) * 5).toFixed(2);
      if (sky !== night + dawn) {
        sky = night + dawn;
        for (const layer of dark) layer.style.opacity = night;
        for (const layer of high) layer.style.opacity = dawn;
        stars.style.opacity = String(Math.min(.9, Number(night)));
      }
      const here = stops[t > .5 || next === 0 ? next : from];
      const metres = Math.round(mix(stops[from].altitude, stops[next].altitude, next === 0 ? 1 : t) / 10) * 10;
      // At a milestone, exactly what the milestone says.
      altitude.current!.textContent = `${(Math.abs(metres - here.altitude) < 15 ? here.altitude : metres).toLocaleString("en")} m`;
      town.current!.textContent = here.name;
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
  }, [road, stops, places]);

  return (
    <div className={styles.trip} ref={scene} style={{ "--first": road[Math.round(places[0] * (road.length - 1))] } as React.CSSProperties}>
      <div className={styles.back} aria-hidden="true">{scenery}</div>
      <div className={styles.front} aria-hidden="true">
        {front}
        <div className={styles.rider}>{truck}</div>
        <div className={styles.dash}>
          <strong ref={altitude}>{stops[0].altitude} m</strong>
          <span ref={town}>{stops[0].name}</span>
          <div className={styles.gauge}><b>Fuel</b><i /></div>
        </div>
      </div>
      <div className={styles.words}>{children}</div>
    </div>
  );
}
