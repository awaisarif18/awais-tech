"use client";

import { useState } from "react";
import styles from "./home.module.css";

const accounts = [["Account A", .5], ["Account B", 1], ["Account C", 2]] as const;

/** One signal size, resized for each account. */
export function TradeSizes() {
  const [size, setSize] = useState(1);
  return (
    <div className={styles.lots}>
      <label htmlFor="home-lot">Signal size <output htmlFor="home-lot">{size.toFixed(2)} lot</output></label>
      <input id="home-lot" type="range" min="0.2" max="3" step="0.1" value={size} aria-valuetext={`${size.toFixed(2)} lot`} onChange={(event) => setSize(Number(event.target.value))} />
      <dl>
        {accounts.map(([name, multiple]) => <div key={name}><dt>{name}</dt><dd>{(size * multiple).toFixed(2)}</dd></div>)}
      </dl>
      <p className={styles.small}>Example settings: half, equal and double size</p>
    </div>
  );
}
