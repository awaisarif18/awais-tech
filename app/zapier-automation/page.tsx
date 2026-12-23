import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { PagePosts } from "../components/blog-links";
import { JsonLd } from "../components/json-ld";
import night from "../components/night/night.module.css";
import { SunriseEnd } from "../components/night/sunrise-end";
import { RunLog } from "../components/service/run-log";
import { ServiceHero } from "../components/service/service-page";
import styles from "../components/service/service.module.css";
import { Footer } from "../components/site";
import { personId, siteUrl } from "../content/seo";

const title = "Zapier Automations for Small Businesses";
const description = "Zapier automations for small businesses: route leads, onboard clients, approve invoices and catch late shipments. See examples or book a call.";

/** Prebuilt, then refreshed on visits every 5 minutes at most, so scheduled posts appear. */
export const revalidate = 300;

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/zapier-automation" },
};

/** The first workflow below, one app at a time. */
const lead = {
  from: "A quote request comes in",
  lines: [{ mark: "HubSpot", text: "Contact created or updated" }, { mark: "Zapier", text: "Assigned by service or territory" }, { mark: "Slack", text: "The owner gets an alert" }, { mark: "Zapier", text: "Checks for a reply" }],
};
const leads = [
  { ...lead, label: "They don’t reply", result: "The follow-up goes out.", good: true },
  { ...lead, label: "They already replied", result: "No follow-up needed.", good: false },
];

const useCases = [
  {
    title: "Route new leads",
    artwork: {
      src: "/images/zapier/route-new-leads-cover.webp",
      alt: "A quote-request card filed in a sales tray beside a phone.",
      kicker: "Quote form → CRM",
      statement: "The right rep gets the lead.",
      result: "Follow up if there’s no reply.",
    },
    flow: "A quote request creates or updates a contact in HubSpot. Zapier assigns the request based on service or territory and alerts the owner in Slack. Before sending a follow-up, it checks whether the contact has already replied.",
    measure: "Time to first response and leads that went unanswered.",
    source: {
      label: "Zapier Paths",
      href: "https://help.zapier.com/hc/en-us/articles/8496288555917-Add-branching-logic-to-Zap-workflows-with-Paths",
    },
  },
  {
    title: "Onboard clients after signing",
    artwork: {
      src: "/images/zapier/client-onboarding-cover.webp",
      alt: "A signed contract beside a project folder and a completed kickoff checklist.",
      kicker: "E-signature → Project",
      statement: "The contract is signed.",
      result: "The kickoff checklist is ready.",
    },
    flow: "When a DocuSign agreement is complete, Zapier updates the deal, creates a project from a template, and assigns the kickoff checklist. The account owner gets the project link and sees who owns each next step.",
    measure: "Time from signature to kickoff.",
    source: {
      label: "DocuSign integration",
      href: "https://zapier.com/apps/docusign/integrations",
    },
  },
  {
    title: "Approve supplier invoices",
    artwork: {
      src: "/images/zapier/invoice-approvals-cover.webp",
      alt: "An approval stamp next to an invoice marked with a teal check.",
      kicker: "Inbox → Approval",
      statement: "A supplier invoice arrives.",
      result: "Finance gets the approved bill.",
    },
    flow: "An invoice from a shared inbox enters an approval queue. Zapier looks for the same supplier and invoice number, then asks the manager to review the bill. Approved invoices go to finance for payment.",
    measure: "Time to approval and duplicate invoices flagged.",
    source: {
      label: "Zapier approval steps",
      href: "https://help.zapier.com/hc/en-us/articles/38731463206029-Request-approval-to-keep-your-workflow-running-with-Human-in-the-Loop",
    },
  },
  {
    title: "Catch missed shipments",
    artwork: {
      src: "/images/zapier/missed-shipments-cover.webp",
      alt: "A scanner points at an orange exception tag on a warehouse parcel.",
      kicker: "Orders → Fulfillment",
      statement: "An order misses its ship date.",
      result: "Fulfillment gets an exception list.",
    },
    flow: "Each weekday afternoon, Zapier checks paid orders against their shipping records. Any order past its promised ship date without a tracking number goes on one exception list for the fulfillment team.",
    measure: "Overdue orders and time to resolve them.",
    source: {
      label: "Schedule by Zapier",
      href: "https://help.zapier.com/hc/en-us/articles/8496288648461-Schedule-Zap-workflows-to-run-at-specific-intervals",
    },
  },
];

const serviceSchema = {
  "@context": "https://schema.org",
  "@type": "Service",
  "@id": `${siteUrl}/zapier-automation#service`,
  url: `${siteUrl}/zapier-automation`,
  name: title,
  description,
  serviceType: "Workflow automation",
  provider: { "@id": personId },
};

export default function ZapierAutomationPage() {
  return (
    <>
      <JsonLd data={serviceSchema} />
      <main id="main" className={night.page} data-hour="day">
        <ServiceHero
          heading="Zapier automations that handle the next step for you"
          caseStudy={{ href: "/projects/clinic-waitlist-automation", label: "Clinic waitlist case study" }}
          demo={<RunLog label="Follow one lead" runs={leads} />}
        >
          <p className={night.lede}>Connect the apps you already use so the next step starts when a lead comes in, a contract gets signed, or an order falls behind.</p>
          <p>These are example workflows. The <Link href="/projects/clinic-waitlist-automation">clinic waitlist case study</Link> shows one I built end to end, with an interactive demo.</p>
        </ServiceHero>
        <div className={`${night.wrap} ${styles.flows}`}>
          {useCases.map(({ title, artwork, flow, measure, source }) => (
            <article key={title}>
              <div>
                <h2>{title}</h2>
                <p>{flow}</p>
                <p><strong className={night.proof}>What to track.</strong> {measure}</p>
                <a className={night.link} href={source.href}>{source.label}</a>
              </div>
              <figure>
                <Image src={artwork.src} alt={artwork.alt} width={1254} height={1254} sizes="(max-width: 900px) 92vw, 50vw" />
                <figcaption><span>{artwork.kicker}</span><strong>{artwork.statement}</strong><span>{artwork.result}</span></figcaption>
              </figure>
            </article>
          ))}
        </div>
        <PagePosts page="/zapier-automation" />
        <SunriseEnd title="Have a workflow in mind?" text="Bring one task your team repeats every week. We can map what starts it, which apps need to share data, and where someone should step in." />
      </main>
      <Footer />
    </>
  );
}
