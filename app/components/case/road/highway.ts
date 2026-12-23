import { noise } from "../../night/mountains";

/** The Karakoram Highway, one stop for each step of the story. Altitudes in metres, rounded; checked with Open-Meteo in December 2026. */
export const stops = [
  { name: "Islamabad", altitude: 550 },
  { name: "Abbottabad", altitude: 1250 },
  { name: "Besham", altitude: 620 },
  { name: "Chilas", altitude: 1200 },
  { name: "Raikot Bridge", altitude: 1300 },
  { name: "Gilgit", altitude: 1500 },
  { name: "Karimabad, Hunza", altitude: 2400 },
  { name: "Attabad Lake", altitude: 2400 },
  { name: "Gulmit", altitude: 2450 },
  { name: "Passu", altitude: 2450 },
  { name: "Sost", altitude: 2800 },
  { name: "Khunjerab Pass", altitude: 4693 },
];
export type Stop = (typeof stops)[number];

/** Where a stop stands along the drawing, from 0 to 1. */
export const place = (index: number) => .07 + .83 * index / (stops.length - 1);

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const bumps = noise(11);

/** The height of the road at a point of the drawing, from 0 (bottom) to 1 (top). It follows the real altitudes, with some bumps between them. */
function roadHeight(x: number) {
  const at = (x - .07) / .83 * (stops.length - 1);
  const index = Math.min(stops.length - 2, Math.max(0, Math.floor(at)));
  const t = Math.min(1, Math.max(0, at - index));
  const altitude = mix(stops[index].altitude, stops[index + 1].altitude, t * t * (3 - 2 * t));
  return .36 + .4 * altitude / 4693 + .035 * (bumps(x * 46) - .5) * Math.sin(Math.PI * t) ** 2;
}

/** The road as 361 heights, for the drawing on the server and for the truck in the browser. */
export const road = Array.from({ length: 361 }, (_, index) => Math.round(roadHeight(index / 360) * 1000) / 1000);
