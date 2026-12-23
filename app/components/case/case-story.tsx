import Image from "next/image";
import Link from "next/link";
import { pictures } from "../../content/pictures";
import { projects } from "../../content/projects";
import { LinkPreview } from "../aceternity/link-preview";
import night from "../night/night.module.css";
import styles from "./case.module.css";
import { scenes } from "./scenes";
import { StepText } from "./step-text";

type Project = (typeof projects)[number];

/** The title and where to go from here. */
function HeroWords({ project }: { project: Project }) {
  const { kind, title, premise, status, actions, service, caption } = project;
  const demo = scenes[kind].demo;
  // One filled button: the demo on this page if there is one, otherwise the live app.
  const main = demo ? undefined : actions.find(({ label }) => label === "Open Live App");
  return (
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
      {!scenes[kind].stage && <p className={night.small}>{caption}</p>}
    </div>
  );
}

/** The first screen: the project's picture, or a stage of its own. */
export function CaseHero({ project }: { project: Project }) {
  const Stage = scenes[project.kind].stage;
  if (Stage) return <Stage><HeroWords project={project} /></Stage>;
  const { src, alt, width, height } = pictures[project.kind];
  return (
    <header className={styles.hero}>
      <Image src={src} alt={alt} width={width} height={height} sizes="(max-width: 800px) 88vw, 100vw" loading="eager" fetchPriority="high" />
      <HeroWords project={project} />
    </header>
  );
}

/** The story: a place of its own (see scenes.tsx), or the steps left and right of one line of light. */
export function CaseStory({ project: { kind, steps } }: { project: Project }) {
  const Story = scenes[kind].story;
  if (Story) return <Story steps={steps} />;
  return (
    <div className={`${night.wrap} ${styles.story}`}>
      <div className={styles.thread} aria-hidden="true"><b /></div>
      {steps.map((step, index) => <section key={step.title} className={styles.step} data-side={index % 2 ? "left" : "right"}><StepText step={step} /></section>)}
    </div>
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
