import { memo, type CSSProperties, type ReactNode } from "react";
import type { Scene } from "../../../content/profile";
import styles from "./camera.module.css";

/** Each picture is this wide, and they stand next to each other in one long valley. */
export const pictureWidth = 500;

const slips = Array.from({ length: 10 }, (_, index) => {
  const right = index % 2;
  return {
    color: right ? "#e8703a" : "#3fae8a",
    style: { "--from": `${222 + (index % 5) * 14}px`, "--to": `${(right ? 300 : 200) + (index % 3 - 1) * 12}px`, "--tilt": `${(index * 37) % 50 - 25}deg`, "--wait": `${index * 260}ms` } as CSSProperties,
  };
});

// One window lights up first, and the others follow from there.
const firstWindow = { row: 5, column: 3 };
const windows = Array.from({ length: 56 }, (_, index) => {
  const row = Math.floor(index / 8), column = index % 8;
  return { x: 174 + column * 19.4, y: 60 + row * 22.6, far: Math.hypot((row - firstWindow.row) * 1.15, column - firstWindow.column) };
});

const booked = [3, 8, 1, 14, 10, 6, 16, 12];
const days = Array.from({ length: 18 }, (_, index) => ({ x: 154 + (index % 6) * 20.8, y: 184 + Math.floor(index / 6) * 17, turn: booked.indexOf(index) }));

/** What stands in front of the camera, each in a picture of 500 by 300 with the ground at about 240. */
const scenes: Record<Scene, ReactNode> = {
  // Survey answers, sorted into good and bad
  sorting: (
    <>
      <path fill="#101729" d="M140 128H360V246H140Z" /><path fill="#1d2743" d="M130 130L250 92L370 130Z" />
      <path fill="#ffdca0" d="M156 142H247V230H156ZM252 142H344V230H252Z" />
      <path fill="#3fae8a" d="M180 207l25.7 -4l1.2 8l-25.7 4zM199 201l25.4 5.4l-1.7 7.8l-25.4 -5.4z" />
      <path fill="#e8703a" d="M281 202l25.6 4.5l-1.4 7.9l-25.6 -4.5zM299 207l25.8 -3.2l1 8l-25.8 3.2z" />
      <path fill="#2f8f72" d="M172 212H228V230H172Z" /><path fill="#c4531a" d="M272 212H328V230H272Z" />
      <path fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" d="M194 221H206M200 215V227M294 221H306" />
    </>
  ),
  // One developer, and more than 50 people who use the result
  office: (
    <>
      <path fill="#101729" d="M164 50H336V248H164Z" /><path fill="#1d2743" d="M156 42H344V52H156Z" />
      {windows.map(({ x, y, far }) => <rect key={`${x} ${y}`} className={far ? styles.window : styles.firstWindow} style={{ "--far": far.toFixed(2) } as CSSProperties} x={x.toFixed(1)} y={y.toFixed(1)} width="13" height="14" />)}
      <path fill="#ffdca0" d="M234 222H266V248H234Z" />
    </>
  ),
  // A clinic, with the calendar where patients book
  clinic: (
    <>
      <path fill="#e9e2d3" d="M130 150H370V248H130Z" /><path fill="#17614f" d="M120 140H380V154H120ZM302 180H346V248H302Z" /><circle cx="338" cy="216" r="2.5" fill="#ffd9a0" />
      <rect x="232" y="96" width="36" height="36" rx="5" fill="#2fa37f" /><path stroke="#fff" strokeWidth="7" d="M250 103V125M239 114H261" />
      <path fill="#14202b" d="M148 166H280V236H148Z" /><path fill="#c4531a" d="M148 166H280V179H148Z" />
      {days.map(({ x, y, turn }) => <rect key={`${x} ${y}`} className={turn < 0 ? styles.day : styles.bookedDay} style={turn < 0 ? undefined : { "--turn": turn } as CSSProperties} x={x.toFixed(1)} y={y} width="16" height="13" rx="2" />)}
    </>
  ),
  // The photographer, with the self-timer running
  photographer: (
    <>
      <g fill="#0a0f1c">
        <path d="M100 300C160 236 220 206 290 200S400 222 460 300Z" /><circle cx="246" cy="140" r="12" />
        <path d="M230 160C234 150 258 150 263 160L268 190L260 214L256 206H248L244 218L234 214L228 188Z" /><path d="M258 158L284 156V163L262 170Z" />
        <rect x="282" y="142" width="26" height="18" rx="3" /><path d="M306 146H315V156H306Z" /><path fill="none" stroke="#0a0f1c" strokeWidth="3" d="M295 160L282 204M295 160L296 204M295 160L310 206" />
      </g>
    </>
  ),
};

/** What keeps moving. It stays out of the photos, because they are live copies and would be drawn again with every step. */
const moving: Partial<Record<Scene, ReactNode>> = {
  sorting: slips.map(({ color, style }, index) => <rect key={index} className={styles.slip} style={style} x="-13" y="-4" width="26" height="8" fill={color} />),
  photographer: <circle className={styles.timer} cx="288" cy="147" r="2.4" fill="#ff5a3c" />,
};

/** A fixed scatter from 0 to 1, so the server and the browser draw the same stars. */
const scatter = (index: number, seed: number) => Math.abs(Math.sin(index * 12.9898 + seed * 78.233) * 43758.5453) % 1;
const stars = Array.from({ length: 90 }, (_, index) => ({ x: scatter(index, 1) * 2000, y: scatter(index, 2) * 125, large: index % 5 === 0, light: .35 + (index % 4) * .18 }));

// Made once, so moving the camera does not work it all out again.
const land = (
  <>
    <linearGradient id="town-sky" x2="0" y2="1"><stop stopColor="#121a34" /><stop offset=".4" stopColor="#262a4c" /><stop offset=".64" stopColor="#7d5560" /></linearGradient>
    <g id="town-land">
      <path fill="url(#town-sky)" d="M0 0H2000V300H0Z" />
      <path fill="#2b2f52" d="M0 157L40 175L150 80L270 170L360 110L480 190L600 95L700 160L820 70L950 175L1060 115L1180 185L1300 90L1420 165L1540 100L1640 170L1790 60L1930 160L2000 125V300H0Z" />
      <path fill="#f3d9c8" d="M150 80L172 98L158 102L148 96L134 95ZM820 70L846 92L828 98L816 88L800 92ZM1300 90L1322 108L1306 112L1294 104L1282 106ZM1790 60L1822 84L1800 92L1786 80L1764 88Z" />
      <path fill="#1a2038" d="M0 230C120 240 180 238 300 232S640 246 800 234S1150 248 1300 234S1560 238 1650 214S1800 186 1860 192S1960 206 2000 208V300H0Z" />
    </g>
    <g fill="#f0ece1">{stars.map(({ x, y, large, light }, index) => <circle key={index} cx={x.toFixed(1)} cy={y.toFixed(1)} r={large ? 1.4 : .8} opacity={light} />)}</g>
  </>
);

/**
 * The valley before sunrise, with one place for each photo. What a visitor has not looked at yet is still dark (`seen`).
 * The photos on the film draw the same places again, by their ids, so they change with it.
 */
export function Town({ places, now, seen, taken }: { places: Scene[]; now: number; seen: boolean[]; taken: boolean[] }) {
  return (
    <svg className={styles.town} viewBox="0 0 2000 300" aria-hidden="true">
      {land}
      {places.map((place, index) => (
        <g key={place} transform={`translate(${index * pictureWidth})`}>
          <g id={`town-${place}`} className={styles.place} data-seen={seen[index] || undefined} data-taken={taken[index] || undefined}>{scenes[place]}</g>
          {index === now && seen[index] && moving[place]}
        </g>
      ))}
    </svg>
  );
}

/** One place as a photo. */
export const Photo = memo(({ place, index }: { place: Scene; index: number }) => (
  <svg viewBox="100 40 300 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <use href="#town-land" x={-index * pictureWidth} /><use href={`#town-${place}`} />
  </svg>
));
Photo.displayName = "Photo";
