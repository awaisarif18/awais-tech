import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { pictures } from "../../content/pictures";
import { projects, type CaseText } from "../../content/projects";
import { LinkPreview } from "../aceternity/link-preview";
import night from "../night/night.module.css";
import styles from "./case.module.css";
import { scenes } from "./scenes";

type Project = (typeof projects)[number];

/** The picture, the title and where to go from here. */
export function CaseHero({ project }: { project: Project }) {
  const { kind, title, premise, status, actions, service, caption } = project;
  const { src, alt, width, height } = pictures[kind];
  const demo = scenes[kind].demo;
  // One filled button: the demo on this page if there is one, otherwise the live app.
  const main = demo ? undefined : actions.find(({ label }) => label === "Open Live App");
  return (
    <header className={styles.hero}>
      <Image src={src} alt={alt} width={width} height={height} sizes="(max-width: 800px) 88vw, 100vw" loading="eager" fetchPriority="high" />
      <div className={night.wrap}>
        <h1>{title}</h1>
        <p className={night.lede}>{premise}</p>
        {status && <p className={night.proof}>{status}</p>}
        <div className={night.links}>
          {demo && <a className={night.button} href={`#${demo.id}`}>{demo.label}</a>}
          {actions.map((action) => (
            <LinkPreview key={action.href} url={action.href} title={action.label} screenshot className={action === main ? night.button : night.link}>{action.label}</LinkPreview>
          ))}
          {service && <Link href={service.href}>{service.label}</Link>}
        </div>
        <p className={night.small}>{caption}</p>
      </div>
    </header>
  );
}

/**
 * The steps of the story, left and right of one thread. A scene (see scenes.tsx) takes the full width:
 * the thread runs into it and, if the story goes on, out of it again.
 */
export function CaseStory({ project }: { project: Project }) {
  const { kind, steps } = project;
  const { token, scene, demo, splitsAt } = scenes[kind];
  const blocks: ReactNode[] = [];
  let run: ReactNode[] = [];

  let split = false;

  const closeRun = () => {
    if (run.length) blocks.push(<Run key={`run-${blocks.length}`} token={token} split={split}>{run}</Run>);
    run = [];
  };
  steps.forEach((step, index) => {
    if (index === splitsAt) {
      closeRun();
      split = true;
    }
    if (scene?.step === index) {
      closeRun();
      blocks.push(<section key={step.title} className={styles.scene} data-scene={kind}><StepText step={step} />{scene.node}</section>);
    } else {
      run.push(<section key={step.title} className={styles.step} data-side={index % 2 ? "left" : "right"}><StepText step={step} /></section>);
    }
    if (demo?.after === index) {
      closeRun();
      blocks.push(<div key="demo" className={styles.scene}>{demo.node}</div>);
    }
  });
  closeRun();
  return <div className={`${night.wrap} ${styles.story}`} data-thread={kind}>{blocks}</div>;
}

function Run({ children, token, split }: { children: ReactNode; token?: string; split: boolean }) {
  return (
    <div className={styles.run} data-split={split || undefined}>
      <div className={styles.thread} aria-hidden="true">{token !== undefined && <b>{token}</b>}</div>
      {children}
    </div>
  );
}

function StepText({ step }: { step: Project["steps"][number] }) {
  return (
    <div className={styles.text}>
      <h2>{step.title}</h2>
      {step.body.map((text, index) => <Paragraph key={index} text={text} />)}
    </div>
  );
}

function Paragraph({ text }: { text: CaseText }) {
  if (typeof text === "string") return <p>{text}</p>;
  return (
    <p>
      {text.map((part, index) => typeof part === "string" ? part : <strong key={index} data-tone={part.tone}>{part.strong}</strong>)}
    </p>
  );
}

/** What it was made with, in one line each. */
export function CaseTools({ project: { tools, skills } }: { project: Project }) {
  return (
    <section className={`${night.wrap} ${styles.tools}`} aria-labelledby="tools-title">
      <h2 id="tools-title">Tools and Skills</h2>
      <ul>
        {tools.map(([name, icon]) => <li key={name}>{icon && <Image src={`/images/tech/${icon}.svg`} alt="" width={26} height={26} unoptimized />}{name}</li>)}
      </ul>
      <p>{skills.join(" · ")}</p>
    </section>
  );
}

/** The next project in the list as a picture to walk into, and the one after it as a link. */
export function NextProject({ slug }: { slug: string }) {
  const index = projects.findIndex((project) => project.slug === slug);
  const [next, after] = [1, 2].map((step) => projects[(index + step) % projects.length]);
  const picture = pictures[next.kind];
  return (
    <nav className={styles.next} aria-label="More projects">
      <Link href={`/projects/${next.slug}`}>
        <Image src={picture.src} alt="" width={picture.width} height={picture.height} sizes="100vw" />
        <span className={night.wrap}>
          <small>Next project</small>
          <strong>{next.title}</strong>
          <span>{next.summary}</span>
        </span>
      </Link>
      <p className={night.wrap}>Or read <Link href={`/projects/${after.slug}`}>{after.title}</Link>, or see <Link href="/projects">all projects</Link>.</p>
    </nav>
  );
}
