"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import styles from "./home.module.css";

const accounts = [
  { name: "Account A", multiple: .5, bar: { x: 1153, y: 355 }, ring: { x: 1333, y: 250 } },
  { name: "Account B", multiple: 2, bar: { x: 1153, y: 617 }, ring: { x: 1333, y: 512 } },
];
const largestSignal = 2;
const largestLot = largestSignal * 2;
/** How long the light takes to reach the accounts. The same time is in home.module.css. */
const travelTime = 1500;

/**
 * The picture is the demo: a trade runs along its wires, and each account's screen fills to its own size.
 * The drawing on top uses the picture's own pixels as coordinates (1586 by 992).
 */
export function TradeStage({ children }: { children: ReactNode }) {
  const [size, setSize] = useState(1);
  // Counts the trades sent. Each one restarts the drawing, and the first plays when the picture comes into view.
  const [trade, setTrade] = useState(0);
  const [arrived, setArrived] = useState(true);
  const picture = useRef<HTMLDivElement>(null);

  function send() {
    setTrade((count) => count + 1);
    setArrived(false);
  }

  useEffect(() => {
    if (!picture.current || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.intersectionRatio < .6) return;
      observer.disconnect();
      send();
    }, { threshold: .6 });
    observer.observe(picture.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (arrived) return;
    const timer = window.setTimeout(() => setArrived(true), travelTime);
    return () => window.clearTimeout(timer);
  }, [arrived, trade]);

  return (
    <div className={styles.stage}>
      <div className={styles.copier} ref={picture}>
        <div className={styles.artwork}>
          <Image src="/images/tradesync-pro-cover.webp" alt="One trading screen wired through TradeSync Pro to two account screens" width={1586} height={992} sizes="(max-width: 800px) 115vw, 130vw" />
          <svg key={trade} viewBox="0 0 1586 992" aria-hidden="true" data-sent={trade > 0 || undefined}>
            {accounts.map(({ name, multiple, bar, ring }) => (
              <g key={name}>
                <rect className={styles.track} x={bar.x - 3} y={bar.y - 3} width="273" height="26" rx="13" />
                <rect className={styles.fill} x={bar.x} y={bar.y} width="266" height="20" rx="10" style={{ "--size": size * multiple / largestLot } as CSSProperties} />
                <circle className={styles.landed} cx={ring.x} cy={ring.y} r="14" />
              </g>
            ))}
            <circle className={styles.sent} cx="371" cy="406" r="14" />
            <path className={styles.pulseIn} pathLength={1} d="M512 456H636" />
            <rect className={styles.unit} x="654" y="282" width="204" height="362" rx="20" />
            <path className={styles.pulseOut} pathLength={1} d="M888 395H945C1005 395 978 292 1035 292H1076" />
            <path className={styles.pulseOut} pathLength={1} d="M888 510H930C985 510 972 564 1030 564H1076" />
          </svg>
        </div>
      </div>
      <div className={styles.wrap}>
        {children}
        <div className={styles.lots}>
          <label htmlFor="home-lot">Trade size <output htmlFor="home-lot">{size.toFixed(2)} lot</output></label>
          <input id="home-lot" type="range" min="0.2" max={largestSignal} step="0.1" value={size} aria-valuetext={`${size.toFixed(2)} lot`} onChange={(event) => setSize(Number(event.target.value))} />
          <dl>
            {accounts.map(({ name, multiple }) => <div key={name} data-waiting={!arrived || undefined}><dt>{name}</dt><dd>{(size * multiple).toFixed(2)}</dd></div>)}
          </dl>
          <div className={styles.sending}>
            <button className={styles.button} type="button" onClick={send}>Send the Trade</button>
            <p role="status">{trade > 0 && (arrived ? "Copied to both." : "Sending…")}</p>
          </div>
          <p className={styles.small}>Example settings: A copies at half size, B at double.</p>
        </div>
      </div>
    </div>
  );
}
