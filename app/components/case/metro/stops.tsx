"use client";

import { useState } from "react";
import night from "../../night/night.module.css";
import { usePlayback } from "../../night/use-playback";
import styles from "./metro.module.css";

/** One instrument, two names: the sign of the same station at two brokers. */
export function TwoSigns() {
  return (
    <div className={styles.signs} aria-hidden="true">
      <p><span>One broker calls it</span><b>XAUUSD</b></p>
      <p><span>Another calls it</span><b>GOLD</b></p>
    </div>
  );
}

export function ChangeHere() {
  return (
    <div className={styles.change} aria-hidden="true">
      <b>Change here for</b>
      <span>PostgreSQL database</span><span>Next.js dashboard</span>
    </div>
  );
}

export function Rooms() {
  return (
    <ul className={styles.rooms} aria-hidden="true">
      <li data-line="main"><b>Provider 1</b><span>this trade</span></li>
      <li data-line="two"><b>Provider 2</b><span>its own subscribers</span></li>
      <li data-line="three"><b>Provider 3</b><span>its own subscribers</span></li>
    </ul>
  );
}

const limits = ["Equity", "Loss", "Position", "Price drift"];

/** The checks before an account copies a trade. Trip one, and the train for Account A stays out. */
export function Signals() {
  const [tripped, setTripped] = useState<string | null>(null);
  return (
    <div className={styles.signals} data-held={tripped ? "true" : undefined}>
      <div data-line="a"><b>Account A</b><strong>0.50</strong><span role="status">{tripped ? `${tripped} limit reached. Not copied.` : "Half size. All clear."}</span></div>
      <div data-line="b"><b>Account B</b><strong>2.00</strong><span>Double size. All clear.</span></div>
      <p id="limits">Trip a limit on Account A</p>
      <div className={styles.lamps} role="group" aria-labelledby="limits">
        {limits.map((limit) => <button key={limit} type="button" aria-pressed={limit === tripped} onClick={() => setTripped(limit === tripped ? null : limit)}><i />{limit}</button>)}
      </div>
    </div>
  );
}

/** One ticket for the whole journey. */
export function TraceTicket() {
  return (
    <div className={styles.ticket} aria-hidden="true">
      <p><span>Trace ID, for example</span><b>7F3A-20</b></p>
      <ol><li>Provider<em>sent</em></li><li>Gateway<em>routed</em></li><li>Copier<em>acknowledged</em></li></ol>
    </div>
  );
}

const service = [
  { title: "Signal delivered", text: "before the restart", said: "Signal delivered." },
  { title: "Gateway down", text: "A signal sent now is missed. Replaying it is outside what I verified.", said: "The gateway is down. The whole map is dark." },
  { title: "Clients return", text: "and register again", said: "Clients are registering again." },
  { title: "New signal delivered", text: "after the reconnect", said: "New signals arrive again." },
];

/** The restart test as the station's service board. While the gateway is down, every line on the map goes dark (metro.module.css). */
export function ServiceBoard() {
  const { step, play, live } = usePlayback(service.length - 1, 1500);
  return (
    <div className={styles.service} data-down={step === 1 || undefined}>
      <ol>
        {service.map(({ title, text }, index) => <li key={title} data-ahead={index > step || undefined} data-now={index === step || undefined}><i /><p><b>{title}</b> {text}</p></li>)}
      </ol>
      <button type="button" className={night.button} onClick={play}>Restart the Gateway</button>
      <p role="status" aria-live={live}>{service[step].said}</p>
    </div>
  );
}
