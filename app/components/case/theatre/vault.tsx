"use client";

import { useState } from "react";
import night from "../../night/night.module.css";
import { Ropes } from "./drawings";
import { cleaned, whole } from "./rehearsals";
import { number, tables, type StageSet } from "./shop";
import styles from "./theatre.module.css";

const tries = {
  agent: { button: "Open It as the Agent", says: "AWS refused. The agent’s key can only add backups." },
  owner: { button: "Open It as the Owner", says: "AWS refused. Until the seven days are over, not even the owner of the account can delete a backup." },
};

/** The vault door. Whoever tries it, the wheel only rattles. */
export function VaultDoor() {
  const [tried, setTried] = useState<keyof typeof tries | null>(null);
  const [turn, setTurn] = useState(0);
  return (
    <div className={styles.vault}>
      <svg viewBox="0 0 440 440" aria-hidden="true">
        <circle cx="220" cy="220" r="214" fill="#2a3642" /><circle cx="220" cy="220" r="190" fill="#8c9aa6" /><circle cx="220" cy="220" r="168" fill="#66757f" />
        <path d="M84 121a168 168 0 0 1 272 0" fill="none" stroke="#7f8e99" strokeWidth="10" />
        <g fill="#cfd8de">{Array.from({ length: 8 }, (_, bolt) => <circle key={bolt} cx="220" cy="42" r="8" transform={`rotate(${bolt * 45} 220 220)`} />)}</g>
        <g key={turn} className={turn ? styles.wheel : undefined}><circle cx="220" cy="262" r="72" fill="none" stroke="#e6ecef" strokeWidth="16" /><path d="M220 190v144M148 262h144" stroke="#e6ecef" strokeWidth="13" /><circle cx="220" cy="262" r="18" fill="#a98652" /></g>
        <rect x="134" y="86" width="172" height="70" rx="8" fill="#0d1216" /><text x="220" y="133" textAnchor="middle" fontSize="35" fontWeight="800" letterSpacing="-1.5" fill="#ffc873">7 days</text>
      </svg>
      <div className={styles.moves}>
        {Object.entries(tries).map(([who, { button }]) => <button key={who} type="button" className={styles.quiet} onClick={() => { setTried(who as keyof typeof tries); setTurn(turn + 1); }}>{button}</button>)}
      </div>
      <p role="status">{tried ? tries[tried].says : "Go on, try both."}</p>
    </div>
  );
}

const nothing: StageSet = {
  ...cleaned, counts: { users: 0, products: 0, orders: 0, payments: 0 },
  ropes: whole.ropes.map(() => false), pieces: whole.pieces.map(() => [false, false, false]), coins: whole.coins.map(() => [false, false, false]),
};

/** The shop burns down, and comes back from the locked backup. It starts restored, which is also what shows without JavaScript. */
export function Fire({ children }: { children: React.ReactNode }) {
  const [burnt, setBurnt] = useState(false);
  const [back, setBack] = useState(false);
  const set = burnt ? nothing : cleaned;
  return (
    <div className={styles.fire} data-burnt={burnt || undefined}>
      <svg className={styles.flames} viewBox="0 0 1200 420" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
        <path d="M-50 420V330C-47 256 -12 225 6 120C17 200 92 236 94 330C97 242 140 204 157 79C169 174 236 217 239 330C242 269 268 244 285 157C296 223 380 252 383 330C386 242 432 204 449 78C460 174 525 217 528 330C531 252 586 218 603 106C615 191 669 229 672 330C675 272 707 248 725 165C736 228 814 256 817 330C820 230 857 186 875 43C886 152 958 201 961 330C964 262 1021 233 1038 136C1049 210 1103 243 1106 330C1108 254 1140 222 1158 113C1169 195 1247 232 1250 330V420z" fill="#a32a18" />
        <path d="M-50 420V360C-48 324 -1 308 13 257C22 296 66 314 68 360C71 289 98 258 112 157C122 234 184 269 186 360C189 313 214 293 228 226C238 277 302 300 305 360C307 311 335 290 350 221C359 274 420 297 423 360C425 292 476 264 490 167C499 240 539 273 541 360C543 287 591 256 605 152C615 231 657 266 659 360C661 321 708 304 723 249C732 291 775 310 777 360C780 310 821 288 835 217C844 271 893 296 895 360C898 303 925 278 939 196C949 258 1011 286 1014 360C1016 314 1051 294 1065 229C1074 279 1129 301 1132 360C1134 321 1184 304 1199 249C1208 291 1248 310 1250 360V420z" fill="#e8662a" />
        <path d="M-50 420V385C-48 343 -8 325 4 265C12 311 48 331 50 385C52 368 93 360 105 335C113 354 148 362 150 385C152 354 192 340 204 296C212 330 248 345 250 385C252 345 273 328 285 270C293 314 348 333 350 385C352 349 385 333 397 281C405 321 448 338 450 385C452 348 481 332 493 280C501 320 548 338 550 385C552 357 577 346 589 306C597 336 648 349 650 385C652 366 670 358 682 330C690 351 748 360 750 385C752 347 786 330 798 276C806 317 848 336 850 385C852 355 883 342 895 300C903 332 948 347 950 385C952 346 988 330 1000 275C1008 317 1048 336 1050 385C1052 361 1096 351 1108 317C1116 343 1148 354 1150 385C1152 359 1170 348 1182 310C1190 338 1248 351 1250 385V420z" fill="#ffc34d" />
      </svg>
      <div className={styles.embers} aria-hidden="true">{Array.from({ length: 9 }, (_, ember) => <i key={ember} />)}</div>
      <div className={night.wrap}>
        <div>
          {children}
          <div className={styles.theatre}>
            <h3>{burnt ? "Nothing left" : back ? "Restored from the vault" : "The shop"}</h3>
            <dl>{tables.map((table) => <div key={table}><dt>{table}</dt><dd data-hit={burnt || undefined}>{number(set.counts[table]!)}</dd></div>)}</dl>
            <p role="status">{burnt ? "No database, and no backup on my computer." : back ? "Every row matches. I compared a fingerprint of each table." : "5,300 rows in four tables."}</p>
          </div>
          <button type="button" className={night.button} onClick={() => { setBack(burnt); setBurnt(!burnt); }}>{burnt ? "Open the Vault" : back ? "Burn It Down Again" : "Burn It Down"}</button>
        </div>
        <div className={styles.box} data-tall aria-hidden="true"><Ropes set={{ ...set, ropes: burnt ? set.ropes : cleaned.ropes }} /></div>
      </div>
    </div>
  );
}
