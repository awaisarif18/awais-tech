import type { StageSet } from "./shop";
import styles from "./stage.module.css";

export const shapes = ["cloud", "moon", "peak", "star", "pine"];

/** The painted scenery, drawn once and used by every stage on the page. */
export function SceneryDrawings() {
  return (
    <svg className={styles.hidden} width="0" height="0" aria-hidden="true">
      <symbol id="set-cloud" viewBox="0 0 90 50"><path d="M14 45a14 14 0 0 1 6-27 20 20 0 0 1 37-5 17 17 0 0 1 21 32z" fill="#f3e6cd" /><path d="M14 45a14 14 0 0 1-7-6h77a17 17 0 0 1-6 6z" fill="#cdb48c" /><path d="M22 27a13 13 0 0 1 9-6" fill="none" stroke="#fffaf0" strokeWidth="3" strokeLinecap="round" /></symbol>
      <symbol id="set-moon" viewBox="0 0 90 50"><path d="M53 2a23 23 0 1 0 15 37A25 25 0 0 1 53 2z" fill="#ffe7b0" /><path d="M36 14a18 18 0 0 0 4 28" fill="none" stroke="#e0bb72" strokeWidth="3" strokeLinecap="round" /></symbol>
      <symbol id="set-peak" viewBox="0 0 90 50"><path d="M3 48 34 5l14 20 9-11 30 34z" fill="#6289a6" /><path d="M34 5v43H3z" fill="#4c7190" /><path d="m34 5 10 14-7 4-5-4-7 1z" fill="#f7ecd9" /></symbol>
      <symbol id="set-star" viewBox="0 0 90 50"><path d="m45 2 6.5 15.5L68 19 55.5 29.5 59 46 45 37.5 31 46l3.5-16.5L22 19l16.5-1.5z" fill="#f2a65a" /><path d="m45 2 6.5 15.5L45 37.5z" fill="#ffc98a" /></symbol>
      <symbol id="set-pine" viewBox="0 0 90 50"><path d="M41 42h8v7h-8z" fill="#7a4b2c" /><path d="M45 1 60 18h-6l12 13h-7l12 13H19l12-13h-7l12-13h-6z" fill="#4f9479" /><path d="M45 1v43H19l12-13h-7l12-13h-6z" fill="#3b7a64" /></symbol>
      <symbol id="set-coin" viewBox="0 0 90 30"><path d="M45 0v8" stroke="#a98652" strokeWidth="3" /><circle cx="45" cy="18" r="11" fill="#ffc34d" /><circle cx="45" cy="18" r="6.5" fill="none" stroke="#a86a10" strokeWidth="2" /></symbol>
    </svg>
  );
}

/** Eight ropes for 1,000 users. What the database lost is on the floor. */
export function Ropes({ set, tags }: { set: StageSet; tags?: boolean }) {
  return (
    <div className={styles.ropes}>
      {set.ropes.map((hangs, rope) => (
        <div key={rope} className={styles.rope} data-idle={rope % 4 === 3 || undefined} data-cut={!hangs || undefined} data-waits={(set.hung !== undefined && rope >= set.hung) || undefined} data-late={set.late === rope || undefined}>
          <i />
          {tags && <span className={styles.phone} data-down={!set.phones[rope] || undefined} />}
          {[0, 1, 2].map((place) => (
            <span key={place} className={styles.spot} data-place={place}>
              <svg className={styles.piece} viewBox="0 0 90 50" data-down={!set.pieces[rope][place] || undefined}><use href={`#set-${shapes[(rope + place * 2) % 5]}`} /></svg>
              <svg className={styles.coin} viewBox="0 0 90 30" data-down={!set.coins[rope][place] || undefined}><use href="#set-coin" /></svg>
            </span>
          ))}
          {set.late === rope && <span className={styles.spot} data-place="late"><svg className={styles.piece} viewBox="0 0 90 50"><use href="#set-star" /></svg></span>}
        </div>
      ))}
    </div>
  );
}

/** The front rows: empty for a rehearsal, full on opening night. */
export function Seats({ full, id }: { full?: boolean; id: string }) {
  return (
    <svg className={styles.seats} aria-hidden="true">
      <pattern id={id} width="104" height="86" patternUnits="userSpaceOnUse">
        {full && <><circle cx="52" cy="25" r="17" fill="#12070b" /><path d="M20 86c0-30 12-43 32-43s32 13 32 43z" fill="#12070b" /></>}
        <path d="M10 86V58q0-16 16-16h52q16 0 16 16v28z" fill="#7a1325" /><path d="M17 86V60q0-11 11-11h48q11 0 11 11v26z" fill="#9c2036" /><path d="M0 70h9v16H0zM95 70h9v16h-9z" fill="#4f2d1a" />
      </pattern>
      <rect width="100%" height="86" fill={`url(#${id})`} />
    </svg>
  );
}

/** The stagehand, who only wants to help. */
export function Stagehand({ shocked, className }: { shocked?: boolean; className?: string }) {
  return (
    <svg className={className} viewBox="0 0 124 124" aria-hidden="true" data-shocked={shocked || undefined}>
      <g className={styles.legs}><path d="M44 96v22" /><path d="M66 96v22" /></g>
      <rect x="30" y="54" width="50" height="46" rx="9" fill="#d9703a" /><path d="M38 54v46M72 54v46" stroke="#8f3d18" strokeWidth="4" />
      <path d="M33 66q-14 6-13 20" fill="none" stroke="#d5dfdc" strokeWidth="9" strokeLinecap="round" />
      <rect x="26" y="18" width="58" height="36" rx="11" fill="#d5dfdc" /><path d="M20 20c4-16 54-22 66-2l14 3-2 5H22z" fill="#2b1a1c" />
      <g className={styles.eyes}><circle cx="46" cy="37" r="5" fill="#2a0c10" /><circle cx="66" cy="37" r="5" fill="#2a0c10" /></g>
      {shocked ? <ellipse cx="56" cy="48.5" rx="4" ry="4.5" fill="#2a0c10" /> : <path d="M49 46q7 5 14 0" fill="none" stroke="#2a0c10" strokeWidth="3" strokeLinecap="round" />}
      <path d="M78 66q14 4 16 16" fill="none" stroke="#d5dfdc" strokeWidth="9" strokeLinecap="round" />
      <g className={styles.shears} fill="none" stroke="#f7ecd9" strokeWidth="5" strokeLinecap="round"><path d="M92 84 116 116" /><path d="M92 84 116 116" /></g><circle cx="92" cy="84" r="6" fill="#a32237" />
    </svg>
  );
}
