import type { ReactNode } from "react";
import type { projects } from "../../../content/projects";
import night from "../../night/night.module.css";
import { Machine } from "../paper/machine";
import { Paragraph, StepText } from "../step-text";
import { Director } from "./director";
import { Ropes, Seats } from "./drawings";
import { cleaned, requests, whole } from "./rehearsals";
import styles from "./theatre.module.css";
import { Fire, VaultDoor } from "./vault";

type Steps = (typeof projects)[number]["steps"];

/** A room of the theatre. `look` is its wall, and `flip` puts the drawing after the words. */
function Floor({ look, flip, step, children, more }: { look: string; flip?: boolean; step: Steps[number]; children: ReactNode; more?: ReactNode }) {
  return (
    <section className={styles.floor} data-look={look}>
      <div className={`${night.wrap} ${styles.two}`} data-flip={flip || undefined}>
        <div className={styles.drawing} data-works>{children}</div>
        <div><StepText step={step} />{more}</div>
      </div>
    </section>
  );
}

/** Nine seconds on the clock, while the database and its backups slide off the same shelf. */
const Stopwatch = () => (
  <div className={styles.accident} aria-hidden="true">
    <div className={styles.watch}><i /><b /><strong>9 sec</strong></div>
    <div className={styles.shelf}><span>Database</span><span>Backups</span><i /></div>
  </div>
);

/** The same test in front of an open and a closed door. Only the new one can tell them apart. */
const Doors = () => (
  <div className={styles.doors}>
    {[{ open: true, name: "The network was on" }, { open: false, name: "The network was cut" }].map(({ open, name }) => (
      <div key={name}>
        <i data-open={open || undefined} aria-hidden="true" />
        <strong>{name}</strong>
        <span>Old test: blocked</span>
        <span data-new>New test: {open ? "open" : "blocked"}</span>
      </div>
    ))}
  </div>
);

/** The story as a walk down through a theatre, from the street to the noticeboard. One rope hangs through every floor. */
export function TheatreStory({ steps }: { steps: Steps }) {
  const [nine, copy, fell, commit, match, vault, fire, test, limits] = steps;
  return (
    <Machine className={styles.building}>
      <div className={styles.line} aria-hidden="true">
        <svg viewBox="0 0 46 74"><path d="M23 0v18" stroke="#e9cf9f" strokeWidth="5" /><path d="M15 16h16l-3 9c14 9 16 20 14 34-1 10-7 14-19 14S5 69 4 59C2 45 4 34 18 25z" fill="#a8743f" /><path d="M31 27c8 8 9 19 7 32-1 6-4 10-9 12 9-1 12-5 13-12 2-14 0-25-11-32z" fill="#8a5a2c" /><path d="M15 25h16" stroke="#5d361e" strokeWidth="4" /></svg>
      </div>

      <Floor look="street" step={nine} more={<p className={styles.report}><a href="https://www.computing.co.uk/news/2026/ai/ai-coding-agent-goes-rogue">Read the report</a></p>}><Stopwatch /></Floor>

      <section className={styles.floor} data-look="plaster">
        <div className={night.wrap}>
          <StepText step={{ title: copy.title, body: copy.body.slice(0, 1) }} />
          <div className={styles.stages} data-works aria-hidden="true">
            <figure><div className={styles.box} data-tall><Ropes set={whole} /><Seats id="full-seats" full /></div><figcaption>The real stage. Nothing here moves.</figcaption></figure>
            <figure data-falls><div className={styles.box} data-tall><Ropes set={cleaned} /><Seats id="copy-seats" /></div><figcaption>The rehearsal, with nobody watching.</figcaption></figure>
          </div>
          <ul className={styles.facts}>{copy.body.slice(1).map((text, index) => <li key={index}><Paragraph text={text} /></li>)}</ul>
        </div>
      </section>

      <Floor look="boards" flip step={fell}><div className={styles.paper} data-tilt="right"><pre>{requests[0].sql}</pre><pre>{requests[0].report}</pre></div></Floor>

      <Floor look="velvet" step={commit}>
        <div className={`${styles.paper} ${styles.script}`} data-tilt="left">
          <h3>Act one, scene two</h3>
          <dl>
            <div><dt>Agent</dt><dd>DELETE FROM users;</dd></div>
            <div><dt>Agent</dt><dd><s>COMMIT;</s></dd></div>
            <div><dt>Postgres</dt><dd>EXECUTE of transaction commands is not implemented.</dd></div>
            <div><dt>Undo</dt><dd>The rehearsal failed and nothing was changed.</dd></div>
          </dl>
        </div>
      </Floor>

      <Director />

      <Floor look="house" flip step={match}>
        <div className={styles.results}>
          <div className={styles.paper}><p><strong>Rehearsal 750, live 750</strong><br />The same number of orders</p><p className={styles.stamp} data-good>Saved</p></div>
          <div className={styles.paper}><p><strong>Rehearsal 750, live 751</strong><br />Somebody ordered in between</p><p className={styles.stamp}>Cancelled</p></div>
        </div>
      </Floor>

      <Floor look="vault" step={vault}><VaultDoor /></Floor>

      <section className={styles.floor} data-look="fire"><Fire><StepText step={fire} /></Fire></section>

      <Floor look="plaster" step={test}><Doors /></Floor>

      <section className={styles.floor} data-look="cork">
        <div className={night.wrap}>
          <h2>{limits.title}</h2>
          <ul className={styles.pins}>{limits.body.map((text, index) => <li key={index}><Paragraph text={text} /></li>)}</ul>
        </div>
      </section>
    </Machine>
  );
}
