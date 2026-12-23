"use client";

import { useState, type CSSProperties, type ReactNode } from "react";
import night from "../../night/night.module.css";
import styles from "./metro.module.css";
import { layTrack, type Point } from "./track";

type Line = "main" | "a" | "b";
type Layout = { name: string; box: [number, number]; lines: Record<Line, Point[]>; others: Point[][]; stops: Record<"provider" | "gateway" | Line, [number, number]> };

const layouts: Layout[] = [
  {
    name: "wide", box: [1440, 430],
    lines: {
      // Starts far outside the drawing, so it reaches the edge of the widest screen.
      main: [{ x: -900, y: 92 }, { x: 420, y: 92 }, { x: 560, y: 232 }, { x: 730, y: 232 }],
      a: [{ x: 730, y: 232 }, { x: 800, y: 232 }, { x: 930, y: 102 }, { x: 1230, y: 102 }],
      b: [{ x: 730, y: 232 }, { x: 800, y: 232 }, { x: 910, y: 342 }, { x: 1300, y: 342 }],
    },
    others: [[{ x: 560, y: -300 }, { x: 560, y: 60 }, { x: 732, y: 232 }, { x: 732, y: 410 }], [{ x: 1000, y: -300 }, { x: 1000, y: 150 }, { x: 918, y: 232 }, { x: 640, y: 232 }, { x: 470, y: 402 }]],
    stops: { provider: [170, 92], gateway: [730, 232], main: [170, 92], a: [1230, 102], b: [1300, 342] },
  },
  {
    name: "tall", box: [390, 440],
    lines: {
      main: [{ x: -40, y: 46 }, { x: 118, y: 46 }, { x: 196, y: 124 }, { x: 196, y: 206 }],
      a: [{ x: 196, y: 206 }, { x: 196, y: 240 }, { x: 82, y: 354 }, { x: 82, y: 392 }],
      b: [{ x: 196, y: 206 }, { x: 196, y: 240 }, { x: 306, y: 350 }, { x: 306, y: 392 }],
    },
    others: [[{ x: 330, y: 12 }, { x: 330, y: 74 }, { x: 198, y: 206 }, { x: -20, y: 206 }], [{ x: 410, y: 150 }, { x: 252, y: 150 }, { x: 196, y: 206 }, { x: 40, y: 362 }, { x: -20, y: 362 }]],
    stops: { provider: [64, 46], gateway: [196, 206], main: [64, 46], a: [82, 392], b: [306, 392] },
  },
];

const car = 24, gap = 6;
/** Four wagons to a lot, and never none. */
const wagons = (lots: number) => Math.max(1, Math.round(lots * 4));
const trainLength = (count: number) => count * (car + gap) - gap;

/** A train is a dashed line: one dash for each wagon, then nothing. */
function train(count: number): CSSProperties {
  return { strokeDasharray: `${Array.from({ length: count }, (_, index) => `${car} ${index === count - 1 ? 9999 : gap}`).join(" ")}` };
}

/** The first screen of TradeSync Pro: a map with one trade on it. The wagons are the lot size, and each account couples its own number. */
export function Terminal({ children }: { children: ReactNode }) {
  const [size, setSize] = useState(1);
  const [trips, setTrips] = useState(0);
  const lots = { main: size, a: size * .5, b: size * 2 };

  return (
    <header className={styles.terminal}>
      {layouts.map(({ name, box, lines, others, stops }) => (
        <div key={name} className={styles.board} data-layout={name} style={{ "--wide": box[0], "--tall": box[1] } as CSSProperties} aria-hidden="true">
          <svg viewBox={`0 0 ${box[0]} ${box[1]}`}>
            {others.map((points, index) => <path key={index} className={styles.other} d={layTrack(points, 34).d} />)}
            {(["a", "b", "main"] as const).map((line) => <path key={line} className={styles.line} data-line={line} d={layTrack(lines[line], 34).d} />)}
            {(["main", "a", "b"] as const).map((line) => {
              const { d, length } = layTrack(lines[line], 34), long = trainLength(wagons(lots[line]));
              // Waiting at the provider before it leaves; standing in the accounts' stations afterwards.
              const home = line === "main" ? stops.main[0] - lines.main[0].x - long / 2 : length - long;
              return <path key={`${line}-${trips}`} className={styles.train} data-line={line} data-sent={trips > 0 || undefined} d={d} style={{ ...train(wagons(lots[line])), "--long": long, "--home": home, "--far": length } as CSSProperties} />;
            })}
          </svg>
          {(["provider", "gateway", "a", "b"] as const).map((stop) => (
            <p key={stop} data-stop={stop} style={{ left: `${stops[stop][0] / box[0] * 100}%`, top: `${stops[stop][1] / box[1] * 100}%` }}>
              <i />
              <b>{{ provider: "Provider", gateway: "Gateway", a: "Account A", b: "Account B" }[stop]}</b>
              {stop !== "gateway" && <span>{lots[stop === "provider" ? "main" : stop].toFixed(2)} lot</span>}
            </p>
          ))}
        </div>
      ))}
      <div className={`${night.wrap} ${styles.controls}`}>
        <label htmlFor="train-size">Trade size <output htmlFor="train-size">{size.toFixed(2)} lot</output></label>
        <input id="train-size" type="range" min="0.5" max="2" step="0.5" value={size} aria-valuetext={`${size.toFixed(2)} lot. Account A copies ${lots.a.toFixed(2)}, Account B ${lots.b.toFixed(2)}.`} onChange={(event) => setSize(Number(event.target.value))} />
        <button type="button" className={night.button} onClick={() => setTrips(trips + 1)}>Send the Trade</button>
        <p>Example settings: Account A copies at half size, Account B at double.</p>
      </div>
      {children}
    </header>
  );
}
