import type { ReactNode } from "react";

/** What a page has on the menu's horizon. */
export type Place = "moon" | "sun" | "lamp" | "lantern" | "survey" | "clinic" | "travel" | "build" | "trade" | "undo";

/** The place of a page. Pages without a line of their own get the lantern (the blog) or the moon. */
export const placeOf = (pathname: string, places: Record<string, Place>): Place => places[pathname] ?? (pathname.startsWith("/blog") ? "lantern" : "moon");

type Horizon = {
  /** Heights at even distances from left to right, 0 is the ground and 1 the highest point. */
  land: number[];
  /** The lit part of the line, and the hill under it. */
  color: string; hill: string;
  /** A dotted line instead of a drawn one. */
  dotted?: boolean;
  /** It leans with the slope. The others stand or hang upright. */
  leans?: boolean;
  /** Stands on the line, in the middle at 0 0. About 20 high. */
  traveller: ReactNode;
};

const peaks = [0, .3, .12, .55, .34, .8, .5, 1, .62, .78, .3, .52, .2, .66, .42, .9, .55, .7, .28, .45, .1, .24, 0];
const hills = [.1, .22, .36, .46, .5, .46, .36, .28, .26, .32, .46, .62, .74, .8, .76, .64, .5, .4, .36, .4, .46, .44, .3, .14];
const flat = [.25, .25];

export const horizons: Record<Place, Horizon> = {
  moon: { land: peaks, color: "#f58a4b", hill: "#24364d", traveller: <><circle cy="-10" r="8.5" fill="#eef0f4" /><circle cx="-2.6" cy="-12" r="1.7" fill="#cfd5df" /><circle cx="2.8" cy="-7.6" r="1.2" fill="#cfd5df" /></> },
  sun: { land: peaks, color: "#f0934e", hill: "#3b5366", traveller: <><circle cy="-10" r="12" fill="#ffb347" opacity=".35" /><circle cy="-10" r="8.5" fill="#ffcf7a" /></> },
  lamp: { land: hills, color: "#ffd9a0", hill: "#22345a", dotted: true, traveller: <><circle cy="-6" r="13" fill="#ffb95c" opacity=".28" /><circle cy="-6" r="6" fill="#ffe2ad" /></> },
  lantern: { land: hills, color: "#ffc36b", hill: "#22315a", traveller: <><circle cy="-9" r="14" fill="#ffa04d" opacity=".25" /><path d="M-5 -16Q0 -23 5 -16" fill="none" stroke="#e9dcc8" strokeWidth="1.6" /><rect x="-5.5" y="-16" width="11" height="15" rx="2.5" fill="#8a4a24" /><rect x="-3.4" y="-13.6" width="6.8" height="10" rx="1.5" fill="#ffe2a0" /></> },
  survey: {
    land: flat, color: "#f2e6cd", hill: "#5d281e",
    traveller: <><rect x="-17" y="-17" width="21" height="8.5" fill="#97d6bd" transform="rotate(-8 -6 -13)" /><rect x="-5" y="-8.5" width="21" height="8.5" fill="#ff9a62" transform="rotate(6 5 -4)" /></>,
  },
  clinic: {
    land: flat, color: "#8fe0bd", hill: "#14504a", dotted: true,
    traveller: <><rect x="-18" y="-18" width="36" height="17" rx="3.5" fill="#fff7e6" /><text y="-4.8" textAnchor="middle" fill="#14202b" fontSize="12.5" fontWeight="800" letterSpacing="-.6">2:30</text></>,
  },
  travel: {
    land: peaks, color: "#e9d9a4", hill: "#33455f", leans: true,
    traveller: (
      <>
        <rect x="-16" y="-17" width="19" height="12.5" rx="1" fill="#b8322a" /><rect x="-16" y="-17" width="19" height="3" fill="#f2b632" />
        <path d="M-13.5 -12.2h4v5h-4zM-3.5 -12.2h4v5h-4z" fill="#1c8f8a" /><path d="M-6.5 -12.6l2.6 3l-2.6 3l-2.6 -3z" fill="#ffcf4f" />
        <path d="M-1 -17L1 -21Q9 -23 13 -19.5L12 -16H3V-17Z" fill="#f2b632" /><path d="M4 -16H12L14.6 -9V-4.5H4Z" fill="#c23b2e" /><path d="M7.5 -14.5H11.2L12.8 -9.6H7.5Z" fill="#ffe3a3" />
        {[-10.5, -4, 9.5].map((x) => <g key={x}><circle cx={x} cy="-3" r="3.3" fill="#0c0f12" /><circle cx={x} cy="-3" r="1.6" fill="#f2b632" /></g>)}
      </>
    ),
  },
  build: {
    land: [0, 0, 0, .2, .2, .2, .2, .4, .4, .4, .4, .6, .6, .6, .6, .8, .8, .8, .8, 1, 1, 1, 1], color: "#ff7a4a", hill: "#243a55",
    traveller: <><path d="M-10 -14L0 -21L10 -14M0 -21V-27" fill="none" stroke="#b9c3cc" strokeWidth="1.3" /><rect x="-16" y="-14" width="32" height="13" rx="1.5" fill="#2f6bc4" /><path d="M-11 -12v9M-6 -12v9M-1 -12v9M4 -12v9M9 -12v9" stroke="#1d4888" strokeWidth="1.6" /></>,
  },
  trade: {
    land: [.15, .15, .15, .15, .85, .85, .85, .85, .85, .15, .15, .15, .15, .15, .15, .85, .85, .85, .85, .15, .15, .15], color: "#ff8a3d", hill: "#0000", leans: true,
    traveller: <>{[-21, -7, 7].map((x) => <rect key={x} x={x} y="-3.4" width="12" height="6.8" rx="1.4" fill="#fff" />)}</>,
  },
  // The stagehand on his beam, over the folds of a curtain
  undo: {
    land: [.6, .6], color: "#ffc873", hill: "#7a1325",
    traveller: <><path d="M-3.5 -4V0M3.5 -4V0" stroke="#f7ecd9" strokeWidth="2.4" strokeLinecap="round" /><rect x="-6" y="-13" width="12" height="10" rx="2" fill="#d9703a" /><rect x="-7" y="-22" width="14" height="9.5" rx="3" fill="#d5dfdc" /><path d="M-8.5 -21C-7 -26 5 -27 8 -22L12 -21V-19.5H-8Z" fill="#5a3034" /><circle cx="-2.4" cy="-17" r="1.4" fill="#2a0c10" /><circle cx="2.8" cy="-17" r="1.4" fill="#2a0c10" /><path d="M8 -10L16 -14M8 -10L16 -7" stroke="#f7ecd9" strokeWidth="1.8" strokeLinecap="round" /></>,
  },
};
