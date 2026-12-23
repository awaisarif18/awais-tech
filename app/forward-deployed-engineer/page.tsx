import type { Metadata } from "next";
import Link from "next/link";
import { Fragment, type ReactNode } from "react";
import "../blog/blog.css";
import { PostToc } from "../blog/post-reading";
import { ReadingToggle } from "../blog/reading-mode";
import { readingRidge } from "../blog/reading-ridge";
import { ReadingSun } from "../blog/reading-sun";
import { JsonLd } from "../components/json-ld";
import night from "../components/night/night.module.css";
import { Ridges } from "../components/night/ridges";
import { SunriseEnd } from "../components/night/sunrise-end";
import { Footer } from "../components/site";
import { staticArticles } from "../content/post-pages";
import { homeImage, personId, role, siteName, siteUrl } from "../content/seo";
import { slugify } from "../lib/blog/content";

const path = "/forward-deployed-engineer";
const title = "What Is a Forward Deployed Engineer?";
const description = "A forward deployed engineer builds software inside a customer’s team. What the role involves, how it differs from similar jobs, and real examples.";
const published = "2026-12-15";
const { minutes } = staticArticles.find((article) => article.slug === path)!;

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: path },
  openGraph: { type: "article", title, description, url: path, siteName, images: [{ url: homeImage, alt: "Awais Arif looking out over mountains at sunset" }] },
  twitter: { card: "summary_large_image" },
};

type Section = { title: string; body: { heading?: string; text: ReactNode }[] };

const sections: Section[] = [
  {
    title: "The short answer",
    body: [
      { text: "A forward deployed engineer (FDE) is a software engineer who works with one customer at a time. They learn how the work happens today, build software for that workflow, and stay until it runs on the customer’s real data." },
      { text: "Most engineers build one feature that many customers use. An FDE works the other way round. They take one customer’s problem and build every part it needs, including the data pipeline, the model and the screen a reviewer clicks through." },
    ],
  },
  {
    title: "Where the name comes from",
    body: [
      { text: "Palantir made the title common. Its engineers worked on site with government and enterprise customers instead of shipping a product from headquarters. “Forward deployed” is a military term for units stationed close to the front line." },
      { text: "AI companies picked up the role for a simple reason. A demo that works on sample data often breaks on a customer’s records, and someone has to be there to find out why." },
    ],
  },
  {
    title: "What the work looks like",
    body: [
      { heading: "Start with the people doing the job", text: "The first days are mostly watching and asking. Which cases take the longest? Which ones does the team argue about? Those exceptions shape the software more than the easy cases do." },
      { heading: "Agree on a good result", text: "Before building anything, we pick real examples and decide what the right output is for each one. That set becomes the test. It also shows which decisions should stay with a person." },
      { heading: "Ship one useful piece", text: "A first version handles one step well and runs on the customer’s own data. Connecting it to the rest of the workflow comes after the team trusts it." },
      { heading: "Stay through the rollout", text: "Real records always contain something the examples missed. When that happens, the engineer who built the tool is still there to fix it." },
    ],
  },
  {
    title: "Examples from my work",
    body: [
      {
        heading: "Survey analysis that reviewers can correct",
        text: <>One comment can praise the flavour and criticise the packaging. My survey pipeline tags each clause on its own, and reviewers can see the clause behind a tag and correct it before using the results. <Link href="/projects/survey-theme-analysis">Read the survey case study</Link>.</>,
      },
      {
        heading: "A waitlist that hands conflicts to a person",
        text: <>When a clinic offers a cancelled slot, someone else might book it first. In my waitlist design, the booking step checks availability again and sends any conflict to reception instead of double-booking. Most of an FDE’s time goes into cases like this one. <Link href="/projects/clinic-waitlist-automation">Read the clinic case study</Link>.</>,
      },
      {
        heading: "A chatbot with a documented failure",
        text: <>My travel guide chatbot cites the PDF pages behind each answer. In testing, it once suggested a 3–4-hour walk to someone who asked for minimal walking, even though the pages it cited were useful. I publish that result because a customer needs to know where a tool falls short. <Link href="/projects/pakistan-north-travel-ai">Read the chatbot case study</Link>.</>,
      },
    ],
  },
  {
    title: "How it differs from similar roles",
    body: [
      { heading: "Software engineer", text: "A product engineer builds a feature that many customers share. An FDE builds what one customer needs, and much of that code never reaches the main product." },
      { heading: "Solutions engineer", text: "A solutions or sales engineer helps a customer evaluate and set up a product, usually around the sale. An FDE owns code that runs in production after it." },
      { heading: "Consultant", text: "A consultant recommends what to change. An FDE writes the code and looks after it until the customer’s team can run it." },
      { heading: "Customer success", text: "Customer success keeps the account healthy. An FDE works on the technical problem underneath." },
    ],
  },
  {
    title: "What “AI” adds to the title",
    body: [
      { text: "A forward deployed AI engineer does the same job with a model inside the workflow. Model output can be wrong in ways normal code is not, so testing carries more weight. I build an evaluation set from the customer’s own examples, measure against it, and decide with the team which outputs a person must check." },
      { text: "In practice that means showing the source behind an answer, letting a reviewer override a tag, or sending low-confidence results to a review queue." },
    ],
  },
  {
    title: "Skills the role needs",
    body: [
      { heading: "Range", text: "In one week an FDE might write a data pipeline, a small web interface and a deployment script." },
      { heading: "Talking to people who aren’t engineers", text: "They know the rules the software has to follow. Most of those rules aren’t written down anywhere." },
      { heading: "Comfort with unclear problems", text: "Nobody hands an FDE a finished spec. Writing one with the customer is part of the job." },
      { heading: "Knowing what not to automate", text: "Some decisions should stay with a person. Spotting them early saves a rebuild later." },
    ],
  },
  {
    title: "When does a team need one?",
    body: [
      { text: "When the work is clearly manual, an off-the-shelf tool almost fits, and the real rules live in a few people’s heads. Also when an AI pilot looked good in a demo and then stalled." },
      { text: "If a standard product already covers the problem, you don’t need an FDE. Buy the product." },
    ],
  },
  {
    title: "Common questions",
    body: [
      { heading: "Do forward deployed engineers write production code?", text: "Yes. That is the main difference from a consultant or a solutions engineer." },
      { heading: "Are FDEs employees or contractors?", text: "Both. At product companies, FDEs are usually employees placed with customers. An independent FDE works the same way, with one client at a time." },
      { heading: "Do FDEs have to work on site?", text: "Some roles are on site and others are remote. What matters is direct access to the people who do the work and to real examples of it." },
    ],
  },
];

const articleSchema = {
  "@context": "https://schema.org",
  "@type": "Article",
  "@id": `${siteUrl}${path}#article`,
  url: `${siteUrl}${path}`,
  mainEntityOfPage: `${siteUrl}${path}`,
  headline: title,
  description,
  image: `${siteUrl}${homeImage}`,
  datePublished: published,
  dateModified: published,
  about: { "@type": "DefinedTerm", name: "Forward deployed engineer" },
  author: { "@type": "Person", "@id": personId, name: siteName, jobTitle: role, url: `${siteUrl}/` },
};

export default function ForwardDeployedEngineerPage() {
  return (
    <>
      <JsonLd data={articleSchema} />
      <main id="main" className={night.page} data-hour="blog">
        <div className="post-page">
          <article>
            <header className={`${night.wrap} ${night.head} post-head`}>
              <h1>What is a forward deployed engineer?</h1>
              <p className={night.lede}>A forward deployed engineer builds software inside a customer’s team, next to the people who will use it. I work as one, so this page explains the role with examples from my own projects.</p>
              <p className="post-meta">By {siteName}, {role} · <time dateTime={published}>15 December 2026</time> · {minutes} min read</p>
              <div className="post-labels"><ReadingToggle /></div>
            </header>
            <div className={`${night.wrap} post-layout`}>
              <div className="post-toc-wrap"><PostToc items={sections.map(({ title }) => ({ id: slugify(title), text: title, level: 2 }))} /></div>
              <div className="post-body">
                {sections.map((section) => (
                  <Fragment key={section.title}>
                    <h2 id={slugify(section.title)}>{section.title}</h2>
                    {section.body.map(({ heading, text }, index) => (
                      <Fragment key={heading ?? index}>
                        {heading && <h3>{heading}</h3>}
                        <p>{text}</p>
                      </Fragment>
                    ))}
                  </Fragment>
                ))}
              </div>
            </div>
          </article>
          <ReadingSun minutes={minutes}><Ridges paths={readingRidge} /></ReadingSun>
        </div>
        <SunriseEnd title="Have a workflow that needs someone close to it?" text="Bring one task and a real example. We can work out whether it needs custom software at all, and what a first version would handle." />
      </main>
      <Footer />
    </>
  );
}
