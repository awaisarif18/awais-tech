import Image from "next/image";
import Link from "next/link";
import type { CSSProperties } from "react";
import { buildEnd, buildLog, clockTime } from "./build-times";
import styles from "./home.module.css";
import { ProjectCopy } from "./project-copy";

// Drawn over the desk picture, in its own pixels (1586 by 992). `at` is when each part lights up:
// 0 is the brief on the phone, 1 is the line reaching the report.
const toServer = "M598 747C640 742 668 728 674 690C680 655 700 638 765 636L894 632C940 631 980 626 1017 621L1103 608";
const toReport = "M1202 593C1290 580 1335 555 1349 465";
const checkpoints = [{ x: 765, y: 636, at: .27 }, { x: 894, y: 632, at: .41 }, { x: 1017, y: 621, at: .53 }];
const ticks = [{ x: 1334, y: 224, at: .96 }, { x: 1320, y: 294, at: .975 }, { x: 1304, y: 366, at: .99 }];
const at = (value: number) => ({ "--at": value }) as CSSProperties;

/**
 * Stays on screen while the clock runs through the night. The light travels from the phone, through the
 * server, to the report, and on phones the camera follows it. Shows the finished build without JavaScript.
 */
export function BuildLab() {
  return (
    <section className={styles.build} aria-labelledby="overnight-ai-build-lab-title" data-scene="build" data-sky="deep" data-time="22:04" data-end="00:18">
      <div className={styles.hold} data-hold>
        <div className={styles.film}>
          <div className={styles.artwork}>
            <Image src="/images/home/desk.webp" alt="A desk at night: a phone sends a brief, and a finished report leans against the wall" width={1586} height={992} sizes="(max-width: 800px) 115vh, 110vw" />
            <svg viewBox="0 0 1586 992" aria-hidden="true">
              <path className={styles.route} d={toServer} />
              <path className={styles.route} d={toReport} />
              {[styles.halo, styles.wire].map((name) => (
                <g key={name} className={name}>
                  <path pathLength={1} d={toServer} style={{ "--from": 0, "--to": .62 } as CSSProperties} />
                  <path pathLength={1} d={toReport} style={{ "--from": .72, "--to": .95 } as CSSProperties} />
                </g>
              ))}
              {checkpoints.map(({ x, y, at: when }) => (
                <g key={x} className={styles.checkpoint} style={at(when)}><circle cx={x} cy={y} r="24" /><circle cx={x} cy={y} r="12" /></g>
              ))}
              <g className={styles.server} style={at(.62)}>
                {[531, 565, 598].map((y) => (
                  <g key={y}><rect x="1104" y={y} width="97" height="33" rx="9" /><circle cx="1171" cy={y + 17} r="4.5" /><circle cx="1185" cy={y + 17} r="4.5" /></g>
                ))}
              </g>
              <ellipse className={styles.delivered} style={at(.94)} cx="1347" cy="440" rx="70" ry="60" />
              {ticks.map(({ x, y, at: when }) => <path key={y} className={styles.tick} style={at(when)} pathLength={1} d={`M${x - 11} ${y + 1}l8 9l15 -19`} />)}
            </svg>
          </div>
        </div>
        <div className={styles.wrap}>
          <ProjectCopy slug="overnight-ai-build-lab" result={false} links={<Link href="/projects">All Projects</Link>}>
            <div className={styles.night}>
              <p className={styles.time} data-build-time aria-hidden="true">{clockTime(buildEnd)}</p>
              <ol>
                {buildLog.map(({ at: minutes, text }) => (
                  <li key={minutes} data-build-step data-now={minutes === buildEnd || undefined}><span className="visually-hidden">{clockTime(minutes)} </span>{text}</li>
                ))}
              </ol>
            </div>
          </ProjectCopy>
        </div>
      </div>
    </section>
  );
}
