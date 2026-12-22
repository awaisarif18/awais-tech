import { ServicePage, serviceMetadata, type ServiceContent } from "../components/service-page";

const content: ServiceContent = {
  path: "/ai-coding-agents",
  title: "AI Coding Agent Setup for Teams",
  description: "Get AI coding agents that take a brief, build and test on a private server, save checkpoints and report back by morning. See the setup.",
  name: "AI Coding Agent Setup",
  serviceType: "AI coding agent infrastructure",
  heading: "AI coding agents that build while you’re away",
  lede: "I set up a private server where AI coding agents take a brief, plan the work, build it, run checks and send back a report. I run this setup for my own projects and can set up the same for your team.",
  caseStudy: { href: "/projects/overnight-ai-build-lab", label: "Build Lab case study" },
  cover: "build",
  caption: "A brief goes in from a phone. A checked build and a report come back.",
  sections: [
    {
      title: "Where it helps",
      intro: "These are the kinds of teams this setup fits. The Overnight AI Build Lab further down is the one I run.",
      body: [
        { heading: "Small teams testing ideas.", text: "A brief in the evening becomes a working prototype and a report to review the next morning." },
        { heading: "Founders without a full engineering team.", text: "Agents do the first build. A person reviews the report and decides what to keep." },
        { heading: "Teams that want agents kept apart from production.", text: "Builds run in their own containers on their own server, and credentials stay outside the build environment." },
      ],
    },
    {
      title: "How I set it up",
      body: [
        { heading: "Briefs from your phone.", text: "You send a brief to a chat bot. Code, logs and build files stay on the server, and you can check a run’s progress from the same chat." },
        { heading: "Plan, build, check, review.", text: "Agents plan the work, implement it, run checks and review the result before the report goes out." },
        { heading: "Checkpoints between tasks.", text: "A plan and task ledger record what finished and where a run stopped. A recoverable failure retries or switches model provider, and a blocked task reports what happened and waits for a person." },
        { heading: "Isolation by default.", text: "Builds run in rootless containers. Published previews run in a separate runtime with CPU and memory limits, and provider and signing credentials stay on the host." },
        { heading: "Releases you can roll back.", text: "For a real app, CI tests and builds it, sends the release to the server over a restricted connection and switches the live version, keeping the previous build for rollback." },
      ],
    },
  ],
  proof: {
    title: "Proof from the Build Lab",
    intro: "My lab runs on one Ubuntu ARM64 server with Telegram for briefs, OpenCode agents, Podman containers and Tailscale for private access.",
    items: [
      <>It built a supplier invoice reviewer that compared an invoice, purchase order and contract and <strong className="case-result">flagged a $200 discrepancy</strong> across 100 units, pointing to the invoice row and the pricing amendment.</>,
      <>That app ships through GitHub Actions to the server, which switches the HTTPS release and <strong className="case-result">keeps the prior build for rollback</strong>.</>,
    ],
    link: "Read how the lab works",
  },
  questions: [
    { heading: "Is it safe to let AI agents run code on a server?", text: "The risk is real, so the setup limits it. Agents build inside rootless containers, previews have their own resource limits, and credentials never enter the build environment. A person still reviews every report before anything ships." },
    { heading: "Which agent tools does it use?", text: "My lab uses OpenCode agents with more than one model provider, so a run can switch provider when one fails. We can look at using the agent tools your team already prefers." },
  ],
  cta: {
    title: "Have a workflow you’d like to prototype?",
    text: "Bring one task that can be defined and checked on its own. We’ll work out what a first run should produce and how you’ll know it succeeded.",
  },
};

/** Prebuilt, then refreshed on visits every 5 minutes at most, so scheduled posts appear. */
export const revalidate = 300;

export const metadata = serviceMetadata(content);

export default function AiCodingAgentsPage() {
  return <ServicePage content={content} />;
}
