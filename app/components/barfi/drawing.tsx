import type { ReactNode } from "react";
import styles from "./barfi.module.css";

/** Turns a drawing of his left side into his right side. */
const Mirrored = ({ children }: { children: ReactNode }) => <g transform="matrix(-1 0 0 1 260 0)">{children}</g>;

const Horn = () => (
  <>
    <path fill="#4a3428" d="M98.1 195.5 L42 14 L125.9 184.5Z" />
    <path fill="#c9a679" d="M96.4 196.2 Q88.8 182.2 87.8 165.6 Q96.9 152.7 103.3 140.8 Q117.2 153.9 117.3 160.7 Q109.5 174 96.4 196.2ZM77.6 135.7 Q70.9 121.4 68.8 105.3 Q73.7 94 76.5 83.5 Q88.1 97.6 89.1 104 Q85 115.8 77.6 135.7ZM58.9 75.2 Q52.9 60.6 49.8 44.9 Q50.6 35.2 49.7 26.2 Q58.9 41.2 60.8 47.3 Q60.5 57.6 58.9 75.2Z" />
    <path fill="#a88560" d="M87 166 Q76.5 153.2 78.3 135.4 Q87.4 122.5 92.4 111.2 Q102.7 125.8 101.4 133.1 Q93.9 146.2 87 166ZM68.3 105.5 Q60.1 91.7 59.3 75.1 Q63.1 64.2 64.2 54.4 Q73.5 69.4 74 76 Q70.9 87.4 68.3 105.5ZM49.5 45 Q43.6 30.3 40.2 14.7 Q42.2 13.9 43.7 13.3 Q44.4 13.1 46.6 19 Q47.9 28.6 49.5 45Z" />
  </>
);

const Ear = () => (
  <g className={styles.ear}>
    <path fill="#a57c57" d="M92 206C62 190 34 194 16 212C36 232 66 236 92 226Z" />
    <path fill="#e0b594" d="M84 211C64 202 46 203 32 212C48 222 66 224 84 221Z" />
  </g>
);

/** The lid hangs half down, and a second one closes the eye for a blink. */
const Eye = ({ x }: { x: number }) => (
  <g transform={`translate(${x} 228)`}>
    <ellipse rx="11.5" ry="10.5" fill="#fff4dc" />
    <g className={styles.look}>
      <circle cx="1" cy="1" r="8.6" fill="#e59a35" />
      <rect x="-5" y="-1.6" width="12" height="5.2" rx="2.4" fill="#1d140e" />
      <circle cx="4" cy="-3" r="1.8" fill="#fff" />
    </g>
    <path fill="#a57c57" d="M-13 -1C-13 -17 13 -17 13 -4Q0 -9 -13 -1Z" transform={x > 130 ? "scale(-1 1)" : undefined} />
    <ellipse className={styles.lid} rx="12.4" ry="11.4" fill="#a57c57" />
  </g>
);

/** What stands behind the invitation: his neck, his beard and his lower jaw. */
export const Neck = () => (
  <svg viewBox="0 0 260 420" aria-hidden="true">
    <path fill="#8a6547" d="M-90 900C-80 330 20 280 84 262L170 300C178 420 176 700 190 900Z" />
    <path fill="#e9dcc3" d="M88 300L80 352L96 340V392L112 366L118 420L132 372L146 402L150 350L164 362L166 296Z" />
    <g className={styles.jaw}>
      <path fill="#d8c5a4" d="M104 300C104 336 116 346 130 346C144 346 156 336 156 300Z" />
      <path fill="#f3e8d2" d="M112 332L116 384L124 366L130 398L137 366L145 382L148 332Z" />
    </g>
  </svg>
);

/** His head, in front of the invitation. The horns reach to 14, his forehead is at 180 and his nose at 295. */
export const Head = ({ outfit }: { outfit: ReactNode }) => (
  <svg viewBox="0 0 260 420" aria-hidden="true">
    <Ear /><Mirrored><Ear /></Mirrored>
    <Horn /><Mirrored><Horn /></Mirrored>
    <path fill="#c39a70" d="M130 172C162 172 176 192 175 220C174 252 164 274 161 298C158 322 146 330 130 330C114 330 102 322 99 298C96 274 86 252 85 220C84 192 98 172 130 172Z" />
    <path fill="#7b573d" d="M130 182C141 190 146 214 144 246L142 282H118L116 246C114 214 119 190 130 182Z" />
    <path fill="#5f4230" d="M104 186C112 166 122 176 130 164C138 176 148 166 156 186C148 182 144 196 138 190C134 206 126 206 122 190C116 196 112 182 104 186Z" />
    <path fill="#f0e3ca" d="M130 276C150 276 162 288 161 304C160 324 146 332 130 332C114 332 100 324 99 304C98 288 110 276 130 276Z" />
    <path fill="#4a3428" d="M130 284C142 284 148 290 146 296C143 304 136 306 130 306C124 306 117 304 114 296C112 290 118 284 130 284Z" />
    <path fill="none" stroke="#4a3428" strokeWidth="2.6" strokeLinecap="round" d="M130 306V314M112 316C118 322 126 320 130 314C134 320 142 322 148 316" />
    <Eye x={101} /><Eye x={159} />
    {outfit}
  </svg>
);
