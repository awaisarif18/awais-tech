import type { CSSProperties } from "react";
import { shapes, Stagehand } from "./drawings";
import type { Progress } from "./shop";
import styles from "./theatre.module.css";

const megabytes = (bytes: number) => (bytes / 1e6).toFixed(1);

/** The download, as a stage that gets built: the stagehand walks along with the bytes and hangs up the scenery behind him. */
export function Building({ share, progress }: { share: number; progress: Progress | null }) {
  const percent = Math.floor(share * 100);
  const downloaded = share >= 1;
  const doing = downloaded ? "Setting up the demo shop" : "Downloading Postgres";
  return (
    <div className={styles.setup} role="progressbar" aria-label="Building your stage" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent} aria-valuetext={downloaded ? doing : `${doing}, ${percent}%`}>
      <div className={styles.loft} style={{ "--done": share } as CSSProperties} aria-hidden="true">
        <div className={styles.walker} data-walks={!downloaded || undefined}><Stagehand /></div>
        <div className={styles.rail}><i /></div>
        <ul>{Array.from({ length: 8 }, (_, piece) => <li key={piece} data-hangs={share * 8 >= piece + 1 || undefined}><svg viewBox="0 0 90 50"><use href={`#set-${shapes[(piece * 3) % 5]}`} /></svg></li>)}</ul>
      </div>
      <p><strong>{doing}…</strong> <span>{downloaded ? "almost there" : progress ? `${percent}%, ${megabytes(progress.loaded)} of ${megabytes(progress.total)} MB` : "connecting"}</span></p>
    </div>
  );
}
