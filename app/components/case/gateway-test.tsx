"use client";

import night from "../night/night.module.css";
import { usePlayback } from "../night/use-playback";
import styles from "./case.module.css";

const stops = [
  { title: "Signal delivered", text: "before the restart", said: "Signal delivered." },
  { title: "Gateway down", text: "A signal sent now is missed. Replaying it is outside what I verified.", said: "The gateway is down." },
  { title: "Clients return", text: "and register again", said: "Clients are registering again." },
  { title: "New signal delivered", text: "after the reconnect", said: "New signals arrive again." },
];

/** The restart test as a line that breaks. */
export function GatewayTest() {
  const { step, play, live } = usePlayback(stops.length - 1);
  return (
    <div className={styles.gateway}>
      <ol>
        {stops.map(({ title, text }, index) => <li key={title} data-ahead={index > step || undefined}><strong>{title}</strong> {text}</li>)}
      </ol>
      <button type="button" className={night.button} onClick={play}>Restart the Gateway</button>
      <p role="status" aria-live={live}>{stops[step].said}</p>
    </div>
  );
}
