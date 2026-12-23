/**
 * The homepage's drawings, made from layered noise that comes out the same every time.
 * They run on the server only, so visitors download finished shapes and none of this code.
 */
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** Smooth random numbers between 0 and 1. */
export function noise(seed: number) {
  const at = (n: number) => {
    const s = Math.sin(n * 127.1 + seed * 311.7) * 43758.5453;
    return s - Math.floor(s);
  };
  return (x: number) => {
    const i = Math.floor(x);
    const f = x - i;
    return mix(at(i), at(i + 1), f * f * (3 - 2 * f));
  };
}

/** A sharp skyline: each layer of noise is folded into peaks, then smaller peaks are added on top. */
function peaks(seed: number, frequency: number) {
  const n = noise(seed);
  return (x: number) => {
    let height = 0;
    let size = .55;
    let f = frequency;
    for (let layer = 0; layer < 6; layer++) {
      height += size * (1 - Math.abs(2 * n(x * f + layer * 17) - 1));
      size *= .48;
      f *= 2.1;
    }
    return height;
  };
}

/** An SVG line across the drawing, written as small whole-number steps to keep the page light. */
function line(height: (x: number) => number, from: number, to: number, points: number) {
  let x = Math.round(from);
  let y = Math.round(height(0));
  let path = `M${x} ${y}l`;
  for (let i = 1; i <= points; i++) {
    const nextX = Math.round(mix(from, to, i / points));
    const nextY = Math.round(height(i / points));
    path += `${i > 1 ? " " : ""}${nextX - x} ${nextY - y}`;
    x = nextX;
    y = nextY;
  }
  return path;
}

type Ridge = { seed: number; frequency: number; base: number; height: number; fill: string };

/** Ridges for a drawing 2000 wide and 1000 tall, listed from the farthest to the nearest. */
export function ridgePaths(ridges: Ridge[], points = 240) {
  return ridges.map(({ seed, frequency, base, height, fill }) => {
    const skyline = peaks(seed, frequency);
    return { fill, d: `${line((x) => base - height * skyline(x), 0, 2000, points)}V1001H0Z` };
  });
}

const bumps = peaks(14, 3.2);
/** The climb behind "How I Work", in a drawing 2000 by 2000. */
const crest = (x: number) => 1580 - 860 * Math.pow(x, 1.25) - 140 * (bumps(x) - .6);

export const trail = {
  hill: `${line(crest, 0, 2000, 240)}V2001H0Z`,
  path: line((x) => crest(.05 + x * .72), 100, 1540, 170),
  /** Where each step stands on the path, in percent. */
  stops: [.05, .385, .72].map((x) => ({ left: x * 100, top: Math.round(crest(x) / 2) / 10 })),
};

/** 32 spots in the valley, spread so that no two lights touch. */
export const valleyLights = (() => {
  const random = noise(77);
  const spots: { x: number; y: number }[] = [];
  for (let k = 0; spots.length < 32 && k < 4000; k++) {
    const x = 5 + 90 * random(k * 1.7 + .3);
    const y = 55 + 33 * random(k * 2.3 + 90.1);
    if (spots.every((spot) => Math.hypot(spot.x - x, (spot.y - y) * .55) > 5.2)) spots.push({ x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10 });
  }
  return spots;
})();
