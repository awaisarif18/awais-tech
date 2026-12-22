export const siteUrl = "https://awaisarif.tech";
export const siteName = "Awais Arif";
export const role = "Forward Deployed AI Engineer";
export const homeTitle = `${siteName} | ${role}`;
export const homeDescription = "I turn manual work into AI tools and automations: document checks, RAG chatbots, survey analysis and more. See my work or book a discovery call.";
export const homeImage = "/images/departure-horizon.webp";
export const personId = `${siteUrl}/#awais-arif`;

type Service = {
  id: string;
  name: string;
  // description: the full text for structured data and llms.txt; summary and proof: the homepage row and the card on /projects.
  description: string;
  summary: string;
  proof: string;
  link?: { href: string; label: string };
};

export const services: Service[] = [
  {
    id: "ai-workflow-automation",
    name: "AI Workflow Automation",
    summary: "Checks documents and records against each other and flags the exceptions for a person.",
    proof: "Invoice reviewer flagged a $200 discrepancy",
    description: "I build AI tools for repetitive document review and record checks, such as comparing an invoice with a purchase order and contract. I test against your examples and flag exceptions for a person to review.",
    link: { href: "/zapier-automation", label: "See Zapier automation examples" },
  },
  {
    id: "rag-chatbot-development",
    name: "RAG Chatbot Development",
    summary: "Answers from your documents and shows the page behind every claim.",
    proof: "Right page first for 30 of 32 test questions",
    description: "I build document chatbots that use retrieval-augmented generation (RAG) to answer questions from your PDFs or internal knowledge base. Each answer can point to the source passage so your team can check it.",
    link: { href: "/rag-chatbots", label: "See how I build RAG chatbots" },
  },
  {
    id: "survey-analysis-automation",
    name: "Open-Ended Survey Analysis",
    summary: "Themes and sentiment per clause, every tag checkable.",
    proof: "94% sentiment accuracy on 500 responses",
    description: "I build tools that find recurring themes and score sentiment in survey responses. Reviewers can see the clause behind each tag and correct it before using the results.",
    link: { href: "/survey-analysis", label: "See how I analyze surveys" },
  },
  {
    id: "ai-coding-agent-setup",
    name: "AI Coding Agent Setup",
    summary: "Agents build overnight in isolated containers and report back.",
    proof: "Checkpointed builds, releases with rollback",
    description: "I set up private servers where AI coding agents take a brief, build and test in isolated containers, save checkpoints, and send back a report for a person to review.",
    link: { href: "/ai-coding-agents", label: "See the agent setup" },
  },
  {
    id: "mt5-trade-copier-development",
    name: "MT5 Trade Copier Development",
    summary: "One signal, sized and risk-checked for each account.",
    proof: "New signals delivered after a gateway restart",
    description: "I build MetaTrader 5 trade copiers and other real-time systems with broker symbol mapping, per-account risk limits, and reconnection you can trace.",
    link: { href: "/mt5-trade-copier", label: "See trade copier development" },
  },
];
