"use client";

import { useState, type CSSProperties } from "react";
import styles from "./demos.module.css";

const accounts = [
  { name: "Account A", rule: "Half size", multiple: .5 },
  { name: "Account B", rule: "Double size", multiple: 2 },
];
const largest = 2;

/** One signal, sized by each account's own rule. */
export function LotSheets() {
  const [size, setSize] = useState(1);
  return (
    <div className={styles.demo}>
      <label className={styles.lot} htmlFor="signal-size">
        <span>Trade size at the provider</span> <output htmlFor="signal-size">{size.toFixed(2)} lot</output>
      </label>
      <input id="signal-size" type="range" min="0.2" max={largest} step="0.1" value={size} aria-valuetext={`${size.toFixed(2)} lot`} onChange={(event) => setSize(Number(event.target.value))} />
      <dl className={styles.accounts}>
        {accounts.map(({ name, rule, multiple }) => (
          <div key={name} style={{ "--fill": size * multiple / (largest * 2) } as CSSProperties}>
            <dt>{name}<span>{rule}</span></dt>
            <dd>{(size * multiple).toFixed(2)}</dd>
          </div>
        ))}
      </dl>
      <p className={styles.note}>Example settings. Each copier can use a fixed size or a multiplier.</p>
    </div>
  );
}
