import Image from "next/image";
import Link from "next/link";
import { buildEnd, buildLog, clockTime } from "./build-times";
import styles from "./home.module.css";
import { ProjectCopy } from "./project-copy";

/** Stays on screen while the clock runs through the night. Shows the finished build without JavaScript. */
export function BuildLab() {
  return (
    <section className={styles.build} aria-labelledby="overnight-ai-build-lab-title" data-scene="build" data-sky="deep" data-time="22:04" data-end="00:18">
      <div className={styles.hold}>
        <Image src="/images/overnight-ai-build-lab-cover.webp" alt="A desk at night, with a lamp, a phone and a finished report" width={1586} height={992} sizes="(max-width: 800px) 70vh, 100vw" />
        <div className={styles.wrap}>
          <ProjectCopy slug="overnight-ai-build-lab" result={false} links={<Link href="/projects">All Projects</Link>}>
            <div className={styles.night}>
              <p className={styles.time} data-build-time aria-hidden="true">{clockTime(buildEnd)}</p>
              <ol>
                {buildLog.map(({ at, text }) => (
                  <li key={at} data-build-step data-now={at === buildEnd || undefined}><span className="visually-hidden">{clockTime(at)} </span>{text}</li>
                ))}
              </ol>
            </div>
          </ProjectCopy>
        </div>
      </div>
    </section>
  );
}
