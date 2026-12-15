import { ArrowRight } from "lucide-react";
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { services } from "../content/seo";
import "./services-list.css";

// Service cards shared by the homepage and /projects. Each card plays a short loop of the
// service at work (classes s1–s6 are the steps, see services-list.css). Each card starts
// 0.7s further into its loop than the one before, so the grid ripples and none waits empty.
// Anchors only on the homepage.
export function ServicesList({ anchors = false }: { anchors?: boolean }) {
  return (
    <div className="services-list">
      {services.map(({ id, name, summary, proof, link }, index) => (
        <article
          key={id}
          id={anchors ? id : undefined}
          className="service-card"
          style={{ "--d": `${(index * -0.7).toFixed(1)}s` } as CSSProperties}
        >
          <div className="service-stage" aria-hidden="true">
            {stages[id]}
            <span className="service-progress" />
          </div>
          <div className="service-body">
            <span className="service-number">{String(index + 1).padStart(2, "0")}</span>
            <h3>{name}</h3>
            <p>{summary}</p>
            <p className="service-proof">{proof}</p>
            {link && <Link className="service-link" href={link.href}><LinkLabel label={link.label} /></Link>}
          </div>
        </article>
      ))}
    </div>
  );
}

// Keeps the arrow on the same line as the label's last word.
function LinkLabel({ label }: { label: string }) {
  const split = label.lastIndexOf(" ");
  return (
    <>
      {label.slice(0, split + 1)}
      <span className="service-link-end">{label.slice(split + 1)}<ArrowRight size={16} aria-hidden="true" /></span>
    </>
  );
}

const stages: Record<string, ReactNode> = {
  "ai-workflow-automation": (
    <>
      <span className="stage-label">Three-way match</span>
      <div className="stage-docs">
        <div className="s1"><span>Invoice</span><strong>$12 / unit</strong></div>
        <div className="s2"><span>Purchase order</span><strong>$12 / unit</strong><em className="s3 is-ok">✓ Matches invoice</em></div>
        <div className="s2"><span>Contract</span><strong>$10 / unit</strong><em className="s4 is-bad">✕ $2 over contract</em></div>
      </div>
      <div className="stage-row">
        <span className="s5 stage-flag">$200 flagged · 100 units</span>
        <span className="s6 stage-muted">→ sent to a reviewer</span>
      </div>
    </>
  ),
  "rag-chatbot-development": (
    <>
      <span className="stage-label">Ask the travel guide</span>
      <div className="s1 stage-question">Where can I refuel before Khunjerab?</div>
      <div className="stage-answer">
        <span className="stage-dots">•••</span>
        <div className="s3 stage-row"><strong>Refuel at Sost.</strong><span className="s4 stage-chip is-ok">[1] Guide · PDF p. 6–8</span></div>
      </div>
      <div className="s5 stage-source">Source passage opens beside the answer</div>
      <div className="s6 stage-muted">Not in the guide? It says so.</div>
    </>
  ),
  "survey-analysis-automation": (
    <>
      <span className="stage-label">One survey response</span>
      <div className="s1 stage-quote">“<span className="stage-underline is-ok">Good flavour.</span> <span className="stage-underline is-bad">Hard to open.</span>”</div>
      <div className="stage-row">
        <span className="s3 stage-chip is-ok">Flavour +</span>
        <span className="s4 stage-chip is-bad">Packaging −</span>
      </div>
      <div className="s6 stage-muted">Two clauses, two tags, both editable</div>
    </>
  ),
  "ai-coding-agent-setup": (
    <>
      <span className="stage-label">Overnight build</span>
      <div className="stage-log">
        <div className="s1 stage-muted">22:04 brief received</div>
        <div className="s2">22:06 plan <b>✓</b></div>
        <div className="s3">23:41 build <b>✓</b> <span className="stage-muted">checkpoint saved</span></div>
        <div className="s4">00:15 checks <b>✓</b></div>
        <div className="s5 is-bad">00:18 report sent for review</div>
      </div>
    </>
  ),
  "mt5-trade-copier-development": (
    <>
      <span className="stage-label">One signal, three accounts</span>
      <div className="stage-copier">
        <span className="s1 stage-signal">BUY</span>
        <svg viewBox="0 0 40 120" preserveAspectRatio="none" fill="none" stroke="var(--rule)" strokeWidth="1.5">
          <path className="stage-line" d="M0 60 C20 60 20 20 40 20" />
          <path className="stage-line" d="M0 60 L40 60" />
          <path className="stage-line" d="M0 60 C20 60 20 100 40 100" />
        </svg>
        <div className="stage-accounts">
          <div className="s3"><span>Account A</span><strong>0.50 lot</strong></div>
          <div className="s4"><span>Account B</span><strong>1.00 lot</strong></div>
          <div className="s5"><span>Account C</span><strong className="is-ok">2.00 lot</strong></div>
        </div>
      </div>
    </>
  ),
};
