"use client";

import night from "../night/night.module.css";
import { usePlayback } from "../night/use-playback";
import styles from "./case.module.css";

const papers = [
  { name: "Invoice", price: "$12", note: "per unit, 100 units", mark: "" },
  { name: "Purchase order", price: "$12", note: "per unit", mark: "Matches the invoice" },
  { name: "Contract", price: "$10", note: "per unit", mark: "$2 less per unit" },
];
const said = ["Reading the invoice.", "The purchase order agrees.", "The contract doesn’t.", "Flagged: $200 across 100 units."];

/** The invoice reviewer's demo case: two papers agree and the third doesn't. */
export function InvoiceCheck() {
  const { step, play, live } = usePlayback(said.length - 1);
  return (
    <div className={styles.invoice}>
      <ul>
        {papers.map(({ name, price, note, mark }, index) => (
          <li key={name} data-ahead={index > step || undefined} data-differs={index === 2 || undefined}>
            <span>{name}</span> <strong>{price}</strong> <span>{note}</span>
            {mark && <em>{mark}</em>}
          </li>
        ))}
      </ul>
      <p className={styles.flag} role="status" aria-live={live}>{said[step]}</p>
      <button type="button" className={night.button} onClick={play}>Check the Invoice</button>
    </div>
  );
}
