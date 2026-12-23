import Link from "next/link";
import { noise, ridgePaths } from "../components/night/mountains";
import night from "../components/night/night.module.css";
import { Ridges } from "../components/night/ridges";
import type { ListEntry } from "./post-list";

const ridges = ridgePaths([
  { seed: 3, frequency: 2.1, base: 700, height: 420, fill: "var(--far)" },
  { seed: 12, frequency: 2.4, base: 830, height: 380, fill: "var(--mid)" },
  { seed: 27, frequency: 1.5, base: 960, height: 260, fill: "var(--near)" },
], 130);

const random = noise(5);
const stars = Array.from({ length: 90 }, (_, i) => ({
  x: Math.round(random(i * 1.7) * 1000), y: Math.round(random(i * 2.3 + 50) ** 1.4 * 400),
  r: Math.round((.5 + random(i * 3.1 + 90) ** 5 * 1.6) * 10) / 10, light: Math.round((.3 + random(i * 1.3 + 30) * .6) * 10) / 10,
}));

/** The newest posts as lit tents: the newest one glows brightest. The list below has the same posts, so screen readers skip the drawing. */
export function Camp({ posts, children }: { posts: ListEntry[]; children: React.ReactNode }) {
  return (
    <header className="camp">
      <svg className="camp-stars" viewBox="0 0 1000 400" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        {stars.map(({ x, y, r, light }, index) => <circle key={index} cx={x} cy={y} r={r} opacity={light} />)}
      </svg>
      <Ridges className="camp-ridges" paths={ridges} />
      <div className={`${night.wrap} camp-words`}>{children}</div>
      <ol className="camp-tents" aria-hidden="true">
        {posts.map(({ href, title }) => (
          <li key={href}>
            <Link href={href} tabIndex={-1}>
              <svg viewBox="0 0 200 126">
                <path className="tent" d="M100 8L188 122H12Z" />
                <path className="tent-side" d="M100 8L188 122H146Z" />
                <path className="tent-door" d="M100 40L118 122H82Z" />
                <path className="tent-pole" d="M100 8L94 0M100 8L106 0" />
              </svg>
              <span>{title}</span>
            </Link>
          </li>
        ))}
      </ol>
    </header>
  );
}
