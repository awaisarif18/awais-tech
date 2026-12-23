"use client";

import { useEffect, useRef, type ReactNode } from "react";
import styles from "./metro.module.css";
import { layTrack, type Point, type Track } from "./track";

/** The lines, from which station to which, how far beside the first one they run, and how many wagons their train has. */
const lines = [
  { id: "main", from: 0, to: 3, side: 0, cars: 4 },
  { id: "two", from: 1, to: 2, side: 1, cars: 3 },
  { id: "three", from: 1, to: 2, side: 2, cars: 5 },
  { id: "a", from: 3, to: 5, side: -.5, cars: 2 },
  { id: "b", from: 3, to: 5, side: .5, cars: 8 },
] as const;
const spacing = 31;

/**
 * Lays the lines through the stations wherever they stand on this screen (data-station), and drives the trains: each one
 * is in a station when that station is in the middle of the screen. The words need none of this.
 */
export function MetroMap({ children, className }: { children: ReactNode; className: string }) {
  const map = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = map.current;
    if (!root) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const stations = [...root.querySelectorAll<HTMLElement>("[data-station]")];
    const legs = [...root.querySelectorAll<HTMLElement>("[data-leg]")];
    const paths = lines.map(({ id }) => root.querySelector(`path[data-line="${id}"]`)!);
    const cars = lines.map(({ id }) => [...root.querySelectorAll<HTMLElement>(`i[data-line="${id}"]`)]);
    let tracks: Track[] = [], centres: number[] = [], top = 0, height = 0, frame = 0, drawn = "";

    function measure() {
      const box = root!.getBoundingClientRect();
      const spots = stations.map((station) => {
        const { left, top: y, width, height: tall } = station.getBoundingClientRect();
        return { x: left - box.left + width / 2, y: y - box.top + tall / 2 };
      });
      const tops = legs.map((leg) => leg.getBoundingClientRect().top - box.top);
      top = box.top + window.scrollY;
      height = box.height;
      centres = spots.map(({ y }) => top + y - window.innerHeight * .44);
      const now = JSON.stringify([box.width, spots, tops].flat());
      if (now === drawn) return ask();
      drawn = now;

      const under = legs[2].lastElementChild!.getBoundingClientRect().bottom - box.top + 40;
      const wide = box.width > 800, beside = wide ? 30 : 15, slant = wide ? 70 : 20;
      tracks = lines.map(({ id, from, to, side }) => {
        const shift = side * beside;
        const points: Point[] = id === "main" ? [{ x: spots[0].x, y: 0 }, { ...spots[0], mark: true }] : [{ ...spots[from], mark: true }, { x: spots[from].x, y: spots[from].y + 12 }, { x: spots[from].x + shift, y: spots[from].y + 12 + Math.abs(shift) }];
        for (let next = from + 1; next <= to; next++) {
          const a = spots[next - 1].x + shift, b = spots[next].x + shift, way = Math.sign(Math.round(b - a));
          // Across the page between two parts of the story. Lines beside each other swap height, so they never cross.
          const y = tops[next] - shift * way;
          if (way) points.push({ x: a, y: y - slant }, { x: a + slant * way, y }, { x: b - slant * way, y }, { x: b, y: y + slant });
          points.push({ x: b, y: spots[next].y, mark: true });
        }
        const last = points[points.length - 1];
        if (id === "two" || id === "three") {
          // The other providers' lines leave the map.
          const y = under - shift;
          points.push(...(wide ? [{ x: last.x, y }, { x: last.x + slant, y: y + slant }, { x: box.width + 200, y: y + slant }] : [{ x: last.x, y: last.y + 150 }]));
        } else if (id !== "main") points.push({ x: last.x, y: height - 8 });
        return layTrack(points, wide ? 40 : 14);
      });
      // A short bar across the track where a line begins or ends, as on every underground map.
      const bar = ({ x, y }: { x: number; y: number }) => `M${x - beside * .8} ${y}H${x + beside * .8}`;
      tracks.forEach(({ d, length, at }, index) => paths[index].setAttribute("d", d + (index === 0 ? bar(at(0)) : index > 2 ? bar(at(length)) : "")));
      root!.dataset.laid = "";
      ask();
    }

    function paint() {
      frame = 0;
      const scroll = window.scrollY;
      if (!tracks.length || scroll < top - window.innerHeight || scroll > top + height) return;
      const after = still ? 0 : centres.findIndex((centre) => centre > scroll);
      const next = after < 0 ? centres.length - 1 : Math.max(1, after);
      // 2.5 is halfway between the third station and the fourth.
      const place = still ? 0 : next - 1 + (scroll - centres[next - 1]) / (centres[next] - centres[next - 1]);

      lines.forEach(({ from }, index) => {
        const { marks, length, at } = tracks[index];
        const leg = Math.min(marks.length - 2, Math.max(0, Math.floor(place - from)));
        const head = marks[leg] + (marks[leg + 1] - marks[leg]) * (place - from - leg);
        cars[index].forEach((wagon, number) => {
          const far = head + 14 - number * spacing;
          const riding = far > 8 && far < length - 8;
          if (riding) {
            const { x, y, angle } = at(far);
            wagon.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${angle.toFixed(3)}rad)`;
          }
          wagon.style.opacity = riding ? "1" : "0";
        });
      });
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
    <div className={className} ref={map}>
      <div className={styles.tracks} aria-hidden="true">
        <svg>{[...lines].reverse().map(({ id }) => <path key={id} className={styles.line} data-line={id} />)}</svg>
        {lines.flatMap(({ id, cars }) => Array.from({ length: cars }, (_, index) => <i key={`${id}-${index}`} data-line={id} />))}
      </div>
      {children}
    </div>
  );
}
