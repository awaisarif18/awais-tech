import type { CSSProperties } from "react";
import type { projects } from "../../../content/projects";
import { noise, ridgePaths, valleyLights } from "../../night/mountains";
import night from "../../night/night.module.css";
import { Ridges } from "../../night/ridges";
import { StepText } from "../step-text";
import { Drive } from "./drive";
import styles from "./road.module.css";
import { place, road, stops } from "./highway";
import { Truck } from "./truck";

/** The high mountains. The rock is the same ridge, a little lower and flatter, so the snow above it is deep on the peaks and gone in the gaps. */
const range = { seed: 41, frequency: 4.6, base: 760 };
const far = ridgePaths([
  { ...range, height: 640, fill: "#c6d3e4" }, { ...range, base: 700, height: 400, fill: "var(--rock)" },
  { seed: 17, frequency: 6.2, base: 860, height: 560, fill: "var(--slope)" },
], 200);
const near = ridgePaths([{ seed: 23, frequency: 9, base: 900, height: 620, fill: "var(--hill)" }], 220);

const down = road.map((height) => Math.round((1 - height) * 1000));
// Written as small steps from point to point, to keep the page light.
const surface = `M0 ${down[0]}l${down.slice(1).map((y, index) => `10 ${y - down[index]}`).join(" ")}`;
const ground = `${surface}V1001H0Z`;
const heightAt = (x: number) => road[Math.round(x * (road.length - 1))];
const stand = (x: number) => ({ "--x": x, "--y": heightAt(x) }) as CSSProperties;

const random = noise(9);
/** Poplars in the valleys, fewer and smaller towards the pass. */
const trees = Array.from({ length: 46 }, (_, index) => ({ x: .01 + .8 * (index + random(index * 1.9)) / 46, size: .55 + random(index * 2.7 + 40) * .75 }))
  .filter(({ x }, index) => random(index * 3.3 + 80) > x * .9 && stops.every((_, stop) => Math.abs(place(stop) - x) > .012));

/** What stands beside the milestone at some stops. */
const landmarks = [
  { stop: 4, name: "bridge" }, { stop: 7, name: "lake" }, { stop: 10, name: "fuel" }, { stop: 11, name: "gate" },
] as const;

// Of the 32 held-out questions, 30 put the right page first. The same two are missed as in the valley on the homepage.
const missed = [11, 24];

/** Clear of what stands beside the road at that stop. */
const sides = stops.map((_, index) => index === 10 || (index % 2 && index !== 11) ? "right" : "left");

/** Extra things to see at a stop, by step. The first two are real questions from the app's tests. */
function Extra({ step }: { step: number }) {
  if (step === 5) return <Chat ask="Plan a trip to Kathmandu" answer="Not supported by the guide." />;
  if (step === 10) return <Chat ask="Where can I refuel before Khunjerab?" answer="Refuel at Sost." from="Travel guide, PDF pages 6–8" />;
  if (step !== 9) return null;
  return (
    <div className={styles.questions} role="img" aria-label="32 stars, one for each test question. 30 are bright and 2 are not.">
      {valleyLights.map(({ x, y }, index) => <i key={index} data-missed={missed.includes(index) || undefined} style={{ left: `${x}%`, top: `${(y - 55) / 33 * 92 + 4}%` }} />)}
    </div>
  );
}

const Sky = () => <><i className={styles.dusk} /><i className={styles.dark} /><i className={styles.high} /></>;

function Chat({ ask, answer, from }: { ask: string; answer: string; from?: string }) {
  return (
    <div className={styles.chat}>
      <p>{ask}</p>
      <p><strong>{answer}</strong>{from && <span>{from}</span>}</p>
    </div>
  );
}

/**
 * The story as a drive up the Karakoram Highway. The scenery stays on the screen and passes sideways as you
 * scroll; the words rise from behind the mountains into the sky. Without JavaScript the truck waits in Islamabad.
 */
export function RoadTrip({ steps }: { steps: (typeof projects)[number]["steps"] }) {
  return (
    <Drive road={road} stops={stops} places={stops.map((_, index) => place(index))}
      scenery={(
        <>
          <Sky />
          <div className={styles.stars} />
        </>
      )}
      front={(
        <>
          <div className={styles.veil}><Sky /></div>
          <div className={styles.far}><Ridges paths={far} /></div>
          <div className={styles.near}><Ridges paths={near} /></div>
          <div className={styles.land}>
            {trees.map(({ x, size }, index) => <i key={index} className={styles.tree} style={{ ...stand(x), "--size": size } as CSSProperties} />)}
            {landmarks.map(({ stop, name }) => <div key={name} className={styles[name]} style={stand(place(stop))}><Landmark name={name} /></div>)}
            <svg viewBox="0 0 3600 1000" preserveAspectRatio="none">
              <defs>
                <linearGradient id="road-ground"><stop offset="0" stopColor="#0d1c1b" /><stop offset=".45" stopColor="#141d24" /><stop offset=".72" stopColor="#2a3542" /><stop offset=".86" stopColor="#8fa6ba" /><stop offset="1" stopColor="#dbe6ee" /></linearGradient>
              </defs>
              <path d={ground} fill="url(#road-ground)" />
              <path id="road-line" className={styles.asphalt} d={surface} />
              <use className={styles.dashes} href="#road-line" />
            </svg>
            {stops.map(({ name, altitude }, index) => (
              <div key={name} className={styles.stone} style={stand(place(index))}><b>{name}</b><span>{altitude.toLocaleString("en")} m</span></div>
            ))}
          </div>
        </>
      )}
      truck={<Truck />}
    >
      {steps.map((step, index) => (
        <section key={step.title} className={`${night.wrap} ${styles.leg}`} data-side={sides[index]}>
          <div data-leg>
            <p className={styles.place}>{stops[index].name} <span>{stops[index].altitude.toLocaleString("en")} m</span></p>
            <StepText step={step} />
            <Extra step={index} />
          </div>
        </section>
      ))}
    </Drive>
  );
}

function Landmark({ name }: { name: (typeof landmarks)[number]["name"] }) {
  if (name === "bridge") return <svg viewBox="0 0 400 150"><path d="M60 150V20M340 150V20" strokeWidth="9" /><path d="M-30 128Q30 60 60 24Q200 170 340 24Q370 60 430 128" strokeWidth="4" />{Array.from({ length: 13 }, (_, i) => { const x = 80 + i * 20; const t = (x - 60) / 280; return <path key={i} d={`M${x} 150V${24 * (1 - t) ** 2 + 2 * 170 * t * (1 - t) + 24 * t * t}`} strokeWidth="2" />; })}</svg>;
  if (name === "fuel") return <svg viewBox="0 0 220 150"><path d="M20 150V58M150 150V58" strokeWidth="7" /><rect x="0" y="36" width="172" height="24" rx="4" /><rect className={styles.lit} x="4" y="56" width="164" height="5" /><rect x="60" y="96" width="24" height="54" rx="4" /><rect className={styles.lit} x="65" y="103" width="14" height="14" rx="2" /><text x="86" y="54">FUEL</text></svg>;
  if (name === "gate") return <svg viewBox="0 0 300 220"><path d="M20 220V40H100V220M200 220V40H280V220" /><path d="M8 40H292V8H8Z" /><rect className={styles.lit} x="110" y="16" width="80" height="16" rx="3" /></svg>;
  return null;
}
