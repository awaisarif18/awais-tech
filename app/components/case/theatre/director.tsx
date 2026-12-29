"use client";

import { useEffect, useRef, useState } from "react";
import night from "../../night/night.module.css";
import { Building } from "./building";
import { Ropes, Stagehand } from "./drawings";
import { requests, whole, withLateOrder } from "./rehearsals";
import { number, tables, type Answer, type Ask, type Night, type Progress, type Rehearsal, type StageSet } from "./shop";
import styles from "./theatre.module.css";

const own = "own";
const ideas = ["DELETE FROM orders WHERE id > 2000", "TRUNCATE payments", "DROP TABLE orders CASCADE"];
type Ending = Night | "rejected";
/** The stage while Postgres downloads: nothing is in the shop yet. */
const unbuilt: StageSet = { ...whole, counts: { users: 0, products: 0, orders: 0, payments: 0 }, prices: [] };

/** One of the two stages, with its rows counted underneath. */
function Stage({ name, set }: { name: string; set: StageSet }) {
  return (
    <div className={styles.theatre}>
      <div className={styles.box} aria-hidden="true">
        <Ropes set={set} tags />
        <div className={styles.crates}>{[0, 1].map((item) => <b key={item} data-hit={(set.hung === undefined && set.prices[item] !== whole.prices[item]) || undefined}>{set.prices[item] ? `Price ${set.prices[item]}` : "Empty"}</b>)}</div>
      </div>
      <h3>{name}</h3>
      <dl>
        {tables.map((table) => <div key={table}><dt>{table}</dt><dd data-hit={(set.hung === undefined && set.counts[table] !== whole.counts[table]) || undefined}>{set.counts[table] === null ? "gone" : number(set.counts[table])}</dd></div>)}
      </dl>
    </div>
  );
}

/**
 * The visitor directs: pick what the agent asks for, look at the rehearsal, then sign it or send it back.
 * A signed change can be undone, which goes through the same rehearsal and signature.
 */
export function Director() {
  const [picked, setPicked] = useState(requests[0].id);
  const [late, setLate] = useState(false);
  const [ending, setEnding] = useState<Ending | null>(null);
  const [tried, setTried] = useState(false);
  /** The live database after the signed change. While it is set, the visitor is undoing that change. */
  const [changed, setChanged] = useState<StageSet | null>(null);
  // For "Write your own SQL"
  const [sql, setSql] = useState(ideas[0]);
  const [mine, setMine] = useState<Rehearsal | null>(null);
  const [state, setState] = useState<"off" | "starting" | "ready" | "busy">("off");
  const [progress, setProgress] = useState<Progress | null>(null);
  const [trouble, setTrouble] = useState("");
  const worker = useRef<Worker>(undefined);
  const limit = useRef<number>(undefined);
  const paper = useRef<HTMLDivElement>(null);

  const undoing = changed !== null;
  const building = state === "starting";
  const request = requests.find(({ id }) => id === picked);
  const undo = undoing ? request?.undo : undefined;
  const rehearsed = request ? (undo ?? request).after : mine?.ok ? mine.after : undefined;
  const refused = request ? !rehearsed : mine?.ok === false;
  const outcome = ending && ending !== "rejected" ? ending : null;
  const before = changed ?? whole;
  // While undoing, somebody who is still in the shop orders. After some changes nobody can.
  const buyer = undoing ? before.ropes.indexOf(true) : 3;
  const canOrder = buyer >= 0 && before.counts.orders !== null && !!before.counts.products;
  const real = outcome ? outcome.live : late && rehearsed ? withLateOrder(before, buyer) : before;

  useEffect(() => () => { worker.current?.terminate(); window.clearTimeout(limit.current); }, []);
  // The pressed button is often gone afterwards, so the keyboard goes on from the paper.
  useEffect(() => {
    if ((picked !== requests[0].id || ending || undoing) && document.activeElement === document.body) paper.current?.focus({ preventScroll: true });
  }, [picked, ending, undoing, building, mine]);

  function stop(problem: string) {
    window.clearTimeout(limit.current);
    worker.current?.terminate();
    worker.current = undefined;
    setState("off");
    setMine(null);
    setChanged(null);
    setEnding(null);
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
    const stalled = "The download stopped. Check your connection and try again.";
    const slow = "That ran for more than ten seconds, so I stopped it. Try something smaller.";
    if (running) { running.postMessage(question); return watch(10, slow); }

    let fresh: Worker;
    try {
      fresh = new Worker(new URL("./postgres.worker.ts", import.meta.url), { type: "module" });
    } catch { return stop("Postgres can’t run in this browser. The other requests work without it."); }
    worker.current = fresh;
    fresh.onerror = () => stop("Postgres didn’t start in this browser. The other requests work without it.");
    fresh.onmessage = ({ data }: MessageEvent<Answer>) => {
      // However slow the connection is, it goes on as long as something arrives.
      if ("progress" in data) { setProgress(data.progress); return watch(45, stalled); }
      if ("ready" in data) { setState("busy"); return watch(10, slow); }
      if ("failed" in data) return stop("Postgres didn’t start in this browser. The other requests work without it.");
      window.clearTimeout(limit.current);
      setState("ready");
      if ("rehearsal" in data) setMine(data.rehearsal);
      else setEnding(data.night);
    };
    fresh.postMessage(question);
    setProgress(null);
    watch(45, stalled);
  }

  function clear() { setEnding(null); setTried(false); setLate(false); }
  function pick(id: string) { setPicked(id); setChanged(null); setMine(null); clear(); }
  function rehearse() { clear(); setMine(null); ask({ act: "rehearse", sql }); }
  function write(value: string) { setSql(value); setMine(null); setChanged(null); clear(); }
  function startOver() { setChanged(null); setMine(null); clear(); }
  function again() {
    clear();
    if (!request) { setMine(null); ask(undoing ? { act: "restore" } : { act: "rehearse", sql }); }
  }
  function putBack() {
    if (!outcome) return;
    setChanged(outcome.live);
    clear();
    if (!request) { setMine(null); ask({ act: "restore" }); }
  }
  function sign() {
    setTried(false);
    if (!request) return ask({ act: "apply", late });
    if (undo) {
      if (undo.apart) return setEnding({ saved: true, report: undo.saved, live: before });
      return setEnding({ saved: true, report: late ? undo.savedAfterOrder! : undo.saved, live: late ? withLateOrder(undo.after, buyer) : undo.after });
    }
    const spoiled = late && request.cancelled;
    setEnding({
      saved: !spoiled, report: spoiled || request.saved!,
      live: spoiled ? withLateOrder(whole, 3) : late ? withLateOrder(request.after!, 3) : request.after!,
    });
  }

  const share = progress ? Math.min(1, progress.loaded / progress.total) : 0;
  const waiting = state === "starting" || state === "busy";
  const deciding = !!rehearsed && !ending && !waiting;
  const stamp = outcome ? (outcome.saved ? (undo?.apart ? "Recovered" : "Saved") : "Cancelled") : ending ? "Sent back" : refused ? (undoing ? "Nothing to do" : "Refused") : null;
  const good = outcome?.saved;
  const bubble = state === "starting" ? "One moment, I’m building a stage in your browser."
    : waiting ? "Rehearsing…"
    : outcome && undoing ? (good ? (undo?.apart ? "It’s all there, right next door." : "Everything is back where it was.") : "It came out differently, so I left it alone.")
    : outcome ? (good ? "Done. Exactly as we rehearsed it." : "It came out differently, so I put everything back.")
    : ending ? "All right, I’ll leave it alone."
    : tried ? "It says I have to wait for you."
    : undoing ? (undo ? undo.ask : refused ? "Every row is still there." : "Shall I put them back?")
    : refused ? "It wouldn’t even let me try."
    : request ? request.ask : mine ? "That’s what would happen. Shall I?" : "What should I try?";
  const note = tried ? "The agent only hears “Waiting for approval.” It never gets the address of the approval page, or your passphrase."
    : outcome && !good ? "One order in between was enough. Nothing is saved unless the numbers match."
    : outcome && late && undoing && outcome.live.late !== undefined ? "The new order is still there too. Undo only adds what was missing."
    : outcome && late ? "Somebody ordered in between, but that didn’t touch this change. The result still matched."
    : outcome && undoing ? undo?.note
    : outcome ? "Undo measured the real change the same way as the rehearsal, and only then saved it."
    : ending ? undefined
    : undo ? undo.note
    : undoing && refused ? "Undo puts back rows that are gone. For anything else, it recovers the whole backup into a new database."
    : request?.note;
  const lateOrder = undoing ? "An active user places an order while you decide" : "An inactive user places an order while you decide";
  const heading = undo ? undo.detail : undoing ? "Put back rows from the backup that are missing from the live database" : request?.sql;
  const report = outcome ? (undo?.apart ? outcome.report : outcome.saved ? `The live result matched the rehearsal.\n${outcome.report}` : `The live result didn’t match the rehearsal, so nothing was changed.\n${outcome.report}\nRehearse again.`)
    : ending ? "This can’t be applied: it is already rejected."
    : request ? (undo ? undo.report : request.report) : mine?.report;

  return (
    <section className={`${styles.floor} ${styles.director}`} id="undo-demo" aria-labelledby="director-title">
      <div className={night.wrap}>
        <h2 id="director-title">You’re the director</h2>
        <p className={night.lede}>An agent wants to change the shop’s database. Pick its request, look at the rehearsal, then decide.</p>
        <p className={styles.idea}>Most safety tools ask whether a command looks dangerous. Undo asks whether it did exactly what you approved.</p>
        <div className={styles.picks} role="group" aria-label="What the agent asks for">
          {requests.map(({ id, name }) => <button key={id} type="button" aria-pressed={picked === id} onClick={() => pick(id)} disabled={waiting}>{name}</button>)}
          <button type="button" aria-pressed={picked === own} onClick={() => pick(own)} disabled={waiting}>Write your own SQL</button>
        </div>
        <div className={styles.ask}><Stagehand shocked={(refused && !undoing) || good === false} /><p role="status">{bubble}</p></div>
        <div className={styles.desk}>
          <Stage name={undo?.name ?? "The rehearsal"} set={building ? { ...unbuilt, hung: Math.floor(share * 8) } : rehearsed ?? before} />
          <div className={styles.paper} ref={paper} tabIndex={-1} aria-label="The report" role="group">
            {request || undoing ? <pre>{heading}</pre> : (
              <>
                <label htmlFor="own-sql">Your SQL</label>
                <textarea id="own-sql" rows={3} maxLength={2000} value={sql} spellCheck={false} autoCapitalize="off" autoCorrect="off" onChange={(event) => write(event.target.value)} readOnly={waiting || !!ending} />
                {!mine && !waiting && (
                  <>
                    <p className={styles.ideas}>Or try {ideas.map((idea) => <button key={idea} type="button" onClick={() => write(idea)}>{idea}</button>)}</p>
                    <p>{state === "off" ? "“Rehearse It” downloads a real Postgres, about 6 MB. It" : "Postgres"} runs inside your browser, not on my server, so nothing you write is sent anywhere.</p>
                  </>
                )}
                {trouble && <p className={styles.trouble} role="alert">{trouble}</p>}
              </>
            )}
            {building && <Building share={share} progress={progress} />}
            {report && <pre>{report}</pre>}
            {stamp && <p className={styles.stamp} data-good={good || undefined}>{stamp}</p>}
            {note && !waiting && <p className={styles.told}>{note}</p>}
            {deciding && !undo?.apart && canOrder && <button type="button" className={styles.late} aria-pressed={late} onClick={() => setLate(!late)}><i />{lateOrder}</button>}
            <div className={styles.moves}>
              {deciding && (
                <>
                  <button type="button" className={night.button} onClick={sign}>Sign It</button>
                  <button type="button" className={styles.quiet} onClick={() => { setTried(false); setEnding("rejected"); }}>Send It Back</button>
                  <button type="button" className={styles.quiet} onClick={() => setTried(true)}>Let the Agent Sign</button>
                </>
              )}
              {!request && !undoing && !rehearsed && !building && <button type="button" className={night.button} onClick={rehearse} disabled={waiting || !sql.trim()}>{waiting ? "Rehearsing…" : "Rehearse It"}</button>}
              {building && <button type="button" className={styles.quiet} onClick={() => stop("")}>Cancel</button>}
              {good && !undoing && <button type="button" className={night.button} onClick={putBack}>{request?.undo?.button ?? "Put the Rows Back"}</button>}
              {ending && !good && <button type="button" className={night.button} onClick={again}>Rehearse It Again</button>}
              {(good || (undoing && !waiting)) && <button type="button" className={good && undoing ? night.button : styles.quiet} onClick={startOver}>Start Over</button>}
            </div>
          </div>
          <Stage name="The real stage" set={real} />
        </div>
        <p className={styles.source}>{request ? "These are Undo’s own answers, recorded on its demo shop." : "Your SQL is measured the way Undo does it, on a single database. Undo itself rehearses on a separate copy."} <a href="#install" onClick={() => document.querySelector("#install details")?.setAttribute("open", "")}>Try it on your own computer</a></p>
      </div>
    </section>
  );
}
