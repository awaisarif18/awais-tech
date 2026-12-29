"use client";

import { useRef, useState } from "react";
import night from "../../night/night.module.css";
import styles from "./theatre.module.css";

const source = "git+https://github.com/awaisarif18/undo";
const settings = (key: string) => `{
  "${key}": {
    "undo": {
      "command": "uvx",
      "args": ["--from", "${source}", "undo-mcp"]
    }
  }
}`;
/** How each kind of app is told about Undo. The same as in its README. */
const apps = [
  { name: "Cursor and most apps", where: "Add this to the app’s MCP settings.", code: settings("mcpServers") },
  { name: "VS Code", where: "Add this to .vscode/mcp.json.", code: settings("servers") },
  { name: "Claude Code", where: "Run this once.", code: `claude mcp add undo --scope user -- uvx --from ${source} undo-mcp` },
];

/** Something to copy. The words stay selectable where a browser doesn't allow copying. */
function Copy({ text, what }: { text: string; what: string }) {
  const [said, setSaid] = useState("");
  const timer = useRef<number>(undefined);
  async function copy() {
    try { await navigator.clipboard.writeText(text); setSaid("Copied"); } catch { setSaid("Select it to copy"); }
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setSaid(""), 2500);
  }
  return (
    <div className={styles.command}>
      <pre tabIndex={0} role="group" aria-label={what}>{text}</pre>
      <button type="button" onClick={copy}><span aria-live="polite">{said || "Copy"}</span><span className="visually-hidden"> {what}</span></button>
    </div>
  );
}

/** How to install Undo, packed in the case a theatre takes on tour. */
export function Tour() {
  const [app, setApp] = useState(0);
  return (
    <section className={styles.floor} data-look="dock" id="install" aria-labelledby="install-title">
      <div className={night.wrap}>
        <h2 id="install-title">Take it on tour</h2>
        <p className={night.lede}>Undo is free and open source, and runs on your own computer. Start with the practice shop. Its data is made up, so nothing can go wrong.</p>
        <details className={styles.case}>
          <summary><i /><span><strong>Open the case</strong> <strong>Close the case</strong> Four steps, from the practice shop to your first rehearsal</span><i /></summary>
          <div className={styles.lid}>
            <p>Pack these first</p>
            <ul>
              <li><a href="https://www.docker.com/">Docker, running</a></li>
              <li><a href="https://docs.astral.sh/uv/">uv</a></li>
              <li><a href="https://git-scm.com/">Git</a></li>
            </ul>
          </div>
          <ol className={styles.pack}>
            <li>
              <h3>Set up the practice shop</h3>
              <Copy what="the download command" text="git clone https://github.com/awaisarif18/undo.git" />
              <Copy what="the start command" text="docker compose --project-directory undo up -d" />
            </li>
            <li>
              <h3>Give Undo the keys</h3>
              <Copy what="the setup command" text={`uvx --from ${source} undo-mcp add shop`} />
              <p>It asks for the shop’s address:</p>
              <Copy what="the shop’s address" text="postgresql://postgres:demo@127.0.0.1:5433/shop" />
              <p>Then you choose a passphrase. Nobody can recover it, so pick one you’ll remember.</p>
            </li>
            <li>
              <h3>Introduce your AI app</h3>
              <div className={styles.apps} role="group" aria-label="Your AI app">{apps.map(({ name }, index) => <button key={name} type="button" aria-pressed={index === app} onClick={() => setApp(index)}>{name}</button>)}</div>
              <p>{apps[app].where} There is no password in it.</p>
              <Copy key={app} what="the settings" text={apps[app].code} />
            </li>
            <li>
              <h3>Ask for something risky</h3>
              <p>Start a new chat, and say:</p>
              <Copy what="the request" text="Clean up inactive users in my shop database." />
              <p>Undo opens the approval page in your browser. Nothing changes until you sign.</p>
            </li>
          </ol>
          <p className={styles.after}>For your own database, use its address in step 2, and don’t give your AI the powerful password anywhere else. Undo has been tested on Windows. <a href="https://github.com/awaisarif18/undo#readme">The README</a> covers recovery, settings and the AWS vault.</p>
        </details>
      </div>
    </section>
  );
}
