"use client";

import { useEffect, useRef, useState } from "react";
import night from "../../night/night.module.css";
import { Ropes, Stagehand } from "./drawings";
import { requests, whole, withLateOrder } from "./rehearsals";
import { number, tables, type Answer, type Ask, type Night, type Rehearsal, type StageSet } from "./shop";
import styles from "./theatre.module.css";

const own = "own";
const ideas = ["DELETE FROM orders WHERE id > 2000", "TRUNCATE payments", "DROP TABLE orders CASCADE"];
type Ending = Night | "rejected";

/** One of the two stages, with its rows counted underneath. */
function Stage({ name, set }: { name: string; set: StageSet }) {
  return (
    <div className={styles.theatre}>
      <div className={styles.box} aria-hidden="true">
        <Ropes set={set} tags />
        <div className={styles.crates}>{[0, 1].map((item) => <b key={item} data-hit={(set.prices[item] !== whole.prices[item]) || undefined}>{set.prices[item] ? `Price ${set.prices[item]}` : "Empty"}</b>)}</div>
      </div>
      <h3>{name}</h3>
      <dl>
        {tables.map((table) => <div key={table}><dt>{table}</dt><dd data-hit={set.counts[table] !== whole.counts[table] || undefined}>{set.counts[table] === null ? "gone" : number(set.counts[table])}</dd></div>)}
      </dl>
    </div>
  );
}

/** The visitor directs: pick what the agent asks for, look at the rehearsal, then sign it or send it back. */
export function Director() {
  const [picked, setPicked] = useState(requests[0].id);
  const [late, setLate] = useState(false);
  const [ending, setEnding] = useState<Ending | null>(null);
  const [tried, setTried] = useState(false);
  // For "Write your own SQL"
  const [sql, setSql] = useState(ideas[0]);
  const [mine, setMine] = useState<Rehearsal | null>(null);
  const [state, setState] = useState<"off" | "starting" | "ready" | "busy">("off");
  const [trouble, setTrouble] = useState("");
  const worker = useRef<Worker>(undefined);
  const limit = useRef<number>(undefined);
  const paper = useRef<HTMLDivElement>(null);

  const request = requests.find(({ id }) => id === picked);
  const rehearsed = request ? request.after : mine?.ok ? mine.after : undefined;
  const refused = request ? !request.after : mine?.ok === false;
  const outcome = ending && ending !== "rejected" ? ending : null;
  const real = outcome ? outcome.live : late && rehearsed ? withLateOrder(whole) : whole;

  useEffect(() => () => { worker.current?.terminate(); window.clearTimeout(limit.current); }, []);
  // The pressed button is gone after a decision, so the keyboard goes on from the paper.
  useEffect(() => { if (ending && document.activeElement === document.body) paper.current?.focus({ preventScroll: true }); }, [ending]);

  function stop(problem: string) {
    window.clearTimeout(limit.current);
    worker.current?.terminate();
    worker.current = undefined;
    setState("off");
    setMine(null);
    setTrouble(problem);
  }

  function ask(question: Ask) {
    setTrouble("");
    const running = worker.current;
    setState(running ? "busy" : "starting");
    const watch = (seconds: number, problem: string) => {
      window.clearTimeout(limit.current);
      limit.current = window.setTimeout(() => stop(problem), seconds * 1000);
    };
    const slow = "That ran for more than ten seconds, so I stopped it. Try something smaller.";
    if (running) { running.postMessage(question); return watch(10, slow); }

    let fresh: Worker;
    try {
      fresh = new Worker(new URL("./postgres.worker.ts", import.meta.url), { type: "module" });
    } catch { return stop("Postgres can’t run in this browser. The other requests work without it."); }
    worker.current = fresh;
    fresh.onerror = () => stop("Postgres didn’t start in this browser. The other requests work without it.");
    fresh.onmessage = ({ data }: MessageEvent<Answer>) => {
      if ("ready" in data) { setState("busy"); return watch(10, slow); }
      if ("failed" in data) return stop("Postgres didn’t start in this browser. The other requests work without it.");
      window.clearTimeout(limit.current);
      setState("ready");
      if ("rehearsal" in data) setMine(data.rehearsal);
      else setEnding(data.night);
    };
    fresh.postMessage(question);
    watch(90, "The download took too long. Check your connection and try again.");
  }

  function pick(id: string) { setPicked(id); setEnding(null); setTried(false); setLate(false); }
  function again() { setEnding(null); setTried(false); if (!request) rehearse(); }
  function rehearse() { setEnding(null); setTried(false); setMine(null); ask({ act: "rehearse", sql }); }
  function write(value: string) { setSql(value); setMine(null); setEnding(null); setTried(false); }
  function sign() {
    setTried(false);
    if (!request) return ask({ act: "apply", sql, late });
    const spoiled = late && request.cancelled;
    setEnding({
      saved: !spoiled, report: spoiled || request.saved!,
      live: spoiled ? withLateOrder(whole) : late ? withLateOrder(request.after!) : request.after!,
    });
  }

  const waiting = state === "starting" || state === "busy";
  const deciding = !!rehearsed && !ending && !waiting;
  const stamp = outcome ? (outcome.saved ? "Saved" : "Cancelled") : ending ? "Sent back" : refused ? "Refused" : null;
  const bubble = state === "starting" ? "One moment, I’m building a stage in your browser."
    : waiting ? "Rehearsing…"
    : outcome ? (outcome.saved ? "Done. Exactly as we rehearsed it." : "It came out differently, so I put everything back.")
    : ending ? "All right, I’ll leave it alone."
    : tried ? "It says I have to wait for you."
    : refused ? "It wouldn’t even let me try."
    : request ? request.ask : mine ? "That’s what would happen. Shall I?" : "What should I try?";

  return (
    <section className={`${styles.floor} ${styles.director}`} id="undo-demo" aria-labelledby="director-title">
      <div className={night.wrap}>
        <h2 id="director-title">You’re the director</h2>
        <p className={night.lede}>An agent wants to change the shop’s database. Pick its request, look at the rehearsal, then decide.</p>
        <div className={styles.picks} role="group" aria-label="What the agent asks for">
          {requests.map(({ id, name }) => <button key={id} type="button" aria-pressed={picked === id} onClick={() => pick(id)} disabled={waiting}>{name}</button>)}
          <button type="button" aria-pressed={picked === own} onClick={() => pick(own)} disabled={waiting}>Write your own SQL</button>
        </div>
        <div className={styles.ask}><Stagehand shocked={refused || outcome?.saved === false} /><p role="status">{bubble}</p></div>
        <div className={styles.desk}>
          <Stage name="The rehearsal" set={rehearsed ?? whole} />
          <div className={styles.paper} ref={paper} tabIndex={-1} aria-label="The report" role="group">
            {request ? <pre>{request.sql}</pre> : (
              <>
                <label htmlFor="own-sql">Your SQL</label>
                <textarea id="own-sql" rows={3} maxLength={2000} value={sql} spellCheck={false} autoCapitalize="off" autoCorrect="off" onChange={(event) => write(event.target.value)} readOnly={waiting || !!ending} />
                {!mine && !waiting && (
                  <>
                    <p className={styles.ideas}>Or try {ideas.map((idea) => <button key={idea} type="button" onClick={() => write(idea)}>{idea}</button>)}</p>
                    <p>This runs a real Postgres with the demo shop inside your browser{state === "off" ? ", a download of about 6 MB" : ""}. Nothing you write is sent anywhere.</p>
                  </>
                )}
                {trouble && <p className={styles.trouble} role="alert">{trouble}</p>}
              </>
            )}
            {(request || mine) && (
              <pre>{outcome ? (outcome.saved ? `The live result matched the rehearsal.\n${outcome.report}` : `The live result didn’t match the rehearsal, so nothing was changed.\n${outcome.report}\nRehearse again.`)
                : ending ? "This can’t be applied: it is already rejected."
                : request ? request.report : mine!.report}</pre>
            )}
            {stamp && <p className={styles.stamp} data-good={stamp === "Saved" || undefined}>{stamp}</p>}
            {tried && <p className={styles.told}>The agent only hears “Waiting for approval.” It never gets the address of the approval page, or your passphrase.</p>}
            {outcome?.saved && late && request && <p className={styles.told}>Somebody ordered in between, but that didn’t touch this change. The result still matched.</p>}
            {deciding && <button type="button" className={styles.late} aria-pressed={late} onClick={() => setLate(!late)}><i />An inactive user places an order while you decide</button>}
            <div className={styles.moves}>
              {deciding && (
                <>
                  <button type="button" className={night.button} onClick={sign}>Sign It</button>
                  <button type="button" className={styles.quiet} onClick={() => setEnding("rejected")}>Send It Back</button>
                  <button type="button" className={styles.quiet} onClick={() => setTried(true)}>Let the Agent Sign</button>
                </>
              )}
              {!request && !rehearsed && <button type="button" className={night.button} onClick={rehearse} disabled={waiting || !sql.trim()}>{state === "starting" ? "Starting Postgres…" : waiting ? "Rehearsing…" : "Rehearse It"}</button>}
              {ending && <button type="button" className={night.button} onClick={again}>Rehearse It Again</button>}
            </div>
          </div>
          <Stage name="The real stage" set={real} />
        </div>
        <p className={styles.source}>{request ? "These are Undo’s own answers, recorded on its demo shop." : "Your SQL is measured the way Undo does it, on a single database. Undo itself rehearses on a separate copy."}</p>
      </div>
    </section>
  );
}
