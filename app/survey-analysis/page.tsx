import { ServicePage, serviceMetadata, type ServiceContent } from "../components/service-page";
import { SurveyDemo } from "../components/survey-demo";
import { surveyLiveAppUrl } from "../content/projects";

const content: ServiceContent = {
  path: "/survey-analysis",
  title: "Open-Ended Survey Analysis With ML",
  description: "Turn open-ended survey responses into themes and clause-level sentiment your analysts can check and correct. Try the interactive demo.",
  name: "Open-Ended Survey Analysis",
  serviceType: "Survey text analysis",
  heading: "Open-ended survey analysis that shows its work",
  lede: "I build tools that turn hundreds of written answers into themes and sentiment you can check. Every tag links back to the clause it came from, and an analyst can correct it before the results go anywhere.",
  caseStudy: { href: "/projects/survey-theme-analysis", label: "Survey case study" },
  cover: "survey",
  caption: "One response, two tags: the flavour clause is positive and the packaging clause is negative.",
  sections: [
    {
      title: "Where it helps",
      intro: "These are examples of the surveys this kind of tool handles. The survey pipeline further down is the one I’ve built and measured.",
      body: [
        { heading: "Product and taste tests.", text: "Panel comments about a new flavour, pack or recipe, grouped into themes like taste, sweetness or packaging, each with its own sentiment." },
        { heading: "Customer feedback.", text: "The free-text box after an NPS or satisfaction score, where the reason behind the number usually is." },
        { heading: "Employee surveys.", text: "Open answers about workload, management or tools, summarised by theme without reading every comment by hand." },
        { heading: "Reviews.", text: "Product or app reviews where one review praises one thing and complains about another." },
      ],
    },
    {
      title: "How I build it",
      body: [
        { heading: "Themes come from what people wrote.", text: "The pipeline extracts phrases from the responses and groups similar ones, so themes come from the survey instead of a fixed list. An analyst can set a fixed number of themes when a report needs a particular level of detail." },
        { heading: "Sentiment per clause, not per response.", text: "“Good flavour. Hard to open.” gets a positive flavour tag and a negative packaging tag. A single score for the whole response would lose that." },
        { heading: "Analysts stay in control.", text: "Reviewers can adjust the theme catalogue and correct single tags, then compare their edited result with the automatic one." },
        { heading: "Reproducible reruns on local models.", text: "Saved embeddings let a theme change rerun without starting over, and a one-off correction saves a revision without running the models again. The models run locally, so responses don’t have to go to an outside AI service." },
      ],
    },
  ],
  proof: {
    title: "Proof from a working pipeline",
    intro: "My survey pipeline is a Python and Streamlit app that takes a CSV or Excel file and returns a theme catalogue, sentiment by theme and the clauses behind each tag.",
    items: [
      <><strong className="case-result">80% theme matching</strong> and <strong className="case-result">94% sentiment accuracy</strong> on an internal evaluation set of 500 open-ended responses.</>,
      <>A reproducibility check matched the saved notebook run’s theme catalogue, tags and aspect scores.</>,
    ],
    link: "Read how I built and tested it",
  },
  questions: [
    { heading: "Can AI analyze open-ended survey responses accurately?", text: "It can do most of the sorting, but accuracy depends on the survey and needs measuring. I test against responses your analysts have already tagged, and the tool shows the clause behind each tag so a reviewer can check and fix it." },
    { heading: "Do our survey responses leave our systems?", text: "The pipeline runs its models locally, so responses don’t need to go to an outside AI service. Where it runs is something we agree at the start." },
    { heading: "What file formats does it take?", text: "CSV or Excel, with one response per row." },
  ],
  cta: {
    title: "Have feedback your team still tags by hand?",
    text: "Bring a sample survey or a set of comments. We can work out which decisions to automate and which should stay with your reviewers.",
  },
};

/** Prebuilt, then refreshed on visits every 5 minutes at most, so scheduled posts appear. */
export const revalidate = 300;

export const metadata = serviceMetadata(content);

export default function SurveyAnalysisPage() {
  return (
    <ServicePage content={content}>
      <SurveyDemo liveUrl={surveyLiveAppUrl} />
    </ServicePage>
  );
}
