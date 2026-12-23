import { ServicePage, serviceMetadata, type ServiceContent } from "../components/service/service-page";
import { AskGuide } from "../components/service/ask-guide";
import styles from "../components/service/service.module.css";

const content: ServiceContent = {
  path: "/rag-chatbots",
  title: "RAG Chatbots That Cite Your Documents",
  description: "I build RAG chatbots that answer from your PDFs and knowledge base, cite the passage behind each answer, and say when they don’t know. See how.",
  name: "RAG Chatbot Development",
  serviceType: "Retrieval-augmented generation chatbot development",
  heading: "RAG chatbots that cite your documents",
  lede: "I build chatbots that answer from your PDFs, manuals or knowledge base and show the passage behind every answer. When the documents don’t cover a question, the chatbot says so.",
  caseStudy: { href: "/projects/pakistan-north-travel-ai", label: "Travel AI case study" },
  cover: "travel",
  where: {
    title: "Where it helps",
    intro: "These are examples of where a cited chatbot saves time. The travel guide chatbot further down is the one I’ve built and measured.",
    body: [
      { heading: "Policies and procedures", text: "Staff ask how a process works and get the answer with the clause it comes from, instead of searching a shared drive." },
      { heading: "Product manuals and technical docs", text: "Support and field teams find the right section of a long manual. Each answer points to the page so they can check it before acting." },
      { heading: "Support knowledge bases", text: "Agents get a draft answer built from your own help articles, with links to those articles. Questions the articles don’t cover go to a person." },
      { heading: "Reports and research", text: "Analysts ask across a set of reports and see which document and page supports each point." },
    ],
  },
  how: {
    title: "How I build them",
    body: [
      { heading: "Citations the model can’t invent", text: "The model picks from the passages it was given. Code checks each reference and attaches the real document and page, and a paragraph with a reference that doesn’t check out is dropped." },
      { heading: "An honest “not in the documents”", text: "When your documents don’t answer a question, the chatbot says so instead of filling the gap with general knowledge. I test this on purpose with questions your documents can’t answer." },
      { heading: "Tests built from your questions", text: "We collect real questions your team asks and agree on the right passage for each. I measure whether the system finds it and whether the answer is right, and I rerun those tests after every change." },
      { heading: "Live data kept separate", text: "If the chatbot also needs live information, such as stock levels or weather, that data arrives as its own labelled source. Your documents stay the authority on the things they cover." },
    ],
  },
  proof: {
    title: "Proof from a live chatbot",
    intro: "Pakistan North Travel AI answers from a 92-page travel guide, adds live weather and routes, and cites the PDF page behind each claim.",
    items: [
      <><strong>93.75% Hit@1</strong> and 100% Hit@5 on 32 held-out questions.</>,
      <>A destination the guide doesn’t cover got “not supported” in <strong>5 of 5 runs</strong>, after a padded plan in 4 of 4 before I rewrote the prompt.</>,
      <>Cut-off trip plans fell from 8 of 31 to <strong>0 of 24</strong> after I fixed the output limit.</>,
    ],
    link: "Read how I built and tested it",
  },
  questions: [
    { heading: "How do you stop a RAG chatbot from making things up?", text: "Retrieval gives the model only passages from your documents, and code checks every citation it produces. It can still be wrong, so the tests include questions it should refuse, and each answer shows its source for a person to check." },
    { heading: "What documents can it use?", text: "PDFs, Word files, web pages or an export from your knowledge base. We start with the documents your team already searches by hand." },
  ],
  cta: {
    title: "Have documents people struggle to search?",
    text: "Bring a few real questions and the documents that answer them. We’ll use them to decide what a first version should find, cite and refuse.",
  },
};

/** Prebuilt, then refreshed on visits every 5 minutes at most, so scheduled posts appear. */
export const revalidate = 300;

export const metadata = serviceMetadata(content);

/** One sheet for each test question: orange when the right page of the guide came first. */
function TestSheets() {
  return (
    <div className={styles.sheets} role="img" aria-label="32 sheets of paper, one for each test question. 30 are orange: there, the right page came first.">
      {Array.from({ length: 32 }, (_, index) => <i key={index} data-missed={index === 12 || index === 27 || undefined} />)}
    </div>
  );
}

export default function RagChatbotsPage() {
  return <ServicePage content={content} demo={<AskGuide />} evidence={<TestSheets />} />;
}
