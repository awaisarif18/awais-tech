"use client";

import { CircleCheck, CircleX, TriangleAlert } from "lucide-react";
import type { ReactNode } from "react";
import type { ContentStats } from "../../../lib/blog/content";
import { effectiveTitle, titleSuffix, type SeoCheck } from "../../../lib/blog/seo";
import { LinkCheck, type LinkResults } from "./link-check";
import type { EditorFields } from "./post-editor";

function Counter({ length, good, max }: { length: number; good: [number, number]; max: number }) {
  const tone = length === 0 || length > max ? "bad" : length < good[0] || length > good[1] ? "warn" : "ok";
  return <small className={`ed-counter ed-counter--${tone}`}>{length} / {good[1]}</small>;
}

const icons = {
  pass: <CircleCheck size={16} aria-label="Pass" />,
  warn: <TriangleAlert size={16} aria-label="Warning" />,
  fail: <CircleX size={16} aria-label="Problem" />,
};

function CheckList({ checks }: { checks: SeoCheck[] }) {
  return (
    <ul className="ed-checks">
      {checks.map((check) => (
        <li key={check.id} className={`ed-check ed-check--${check.status}`}>
          {icons[check.status]}
          <span>
            {check.label}
            {check.blocking && <b> · blocks publishing</b>}
            {check.status !== "pass" && check.detail && <small>{check.detail}</small>}
          </span>
        </li>
      ))}
    </ul>
  );
}

export function SeoPanel({ fields, set, checks, speed, stats, coverUrl, readability, linkHints, linkResults, setLinkResults, onShowLink }: {
  fields: EditorFields; set: (patch: Partial<EditorFields>) => void; checks: SeoCheck[]; speed: SeoCheck[] | null; stats: ContentStats; coverUrl?: string | null; readability: ReactNode; linkHints: ReactNode;
  linkResults: LinkResults; setLinkResults: (update: (current: LinkResults) => LinkResults) => void; onShowLink: (href: string) => void;
}) {
  const links = [...new Set([...stats.links, ...stats.ctas.map((cta) => cta.href)].map((href) => href.trim()).filter(Boolean))];
  const title = effectiveTitle(fields) || "Untitled post";
  const description = fields.seoDescription.trim() || fields.excerpt.trim() || stats.firstParagraph.slice(0, 155) || "Add a meta description to control what Google shows here.";
  const order = { fail: 0, warn: 1, pass: 2 };
  const sorted = [...checks].sort((a, b) => order[a.status] - order[b.status]);
  const blocking = checks.filter((check) => check.blocking).length;

  return (
    <div className="ed-panel">
      <section className="ed-serp" aria-label="Google results preview">
        <p className="ed-serp-site">awaisarif.tech › blog › {fields.slug || "…"}</p>
        <p className="ed-serp-title">{title}{titleSuffix}</p>
        <p className="ed-serp-description">{description.length > 160 ? `${description.slice(0, 157)}…` : description}</p>
      </section>

      <section className="ed-social" aria-label="Social share preview">
        <p className="ed-social-label">LinkedIn, X and WhatsApp</p>
        <div className="ed-social-card">
          {coverUrl ? (
            // eslint-disable-next-line @next/next/no-img-element -- studio preview
            <img src={coverUrl} alt="" />
          ) : (
            <div className="ed-social-generated"><span>Awais Arif</span><strong>{title}</strong></div>
          )}
          <div className="ed-social-text">
            <span>awaisarif.tech</span>
            <strong>{title}</strong>
            <p>{description.length > 120 ? `${description.slice(0, 117)}…` : description}</p>
          </div>
        </div>
        {!coverUrl && <small className="studio-hint">No cover image, so a card with the title is generated. A cover of 1200×630 looks best.</small>}
      </section>

      <label className="studio-field">
        <span>Search title <Counter length={(effectiveTitle(fields) + titleSuffix).length} good={[30, 60]} max={70} /></span>
        <input type="text" value={fields.seoTitle} maxLength={120} placeholder={fields.title || "Defaults to the post title"} onChange={(event) => set({ seoTitle: event.target.value })} />
        <small>Leave empty to use the post title. “{titleSuffix.trim()}” is added automatically.</small>
      </label>

      <label className="studio-field">
        <span>Meta description <Counter length={fields.seoDescription.trim().length} good={[70, 155]} max={160} /></span>
        <textarea rows={3} value={fields.seoDescription} maxLength={300} onChange={(event) => set({ seoDescription: event.target.value })} />
        <small>What the reader gets, and a reason to click.</small>
      </label>

      <label className="studio-field">
        <span>Focus keyword</span>
        <input type="text" value={fields.focusKeyword} maxLength={80} placeholder="e.g. rag chatbot for pdfs" onChange={(event) => set({ focusKeyword: event.target.value })} />
      </label>

      <p className="studio-hint">{stats.words} words · {stats.readingMinutes} min read · {stats.headings.length} headings · {stats.images.length} images · {stats.videos} videos</p>

      <section aria-label="SEO checks">
        <h3 className="ed-panel-title">Checks {blocking > 0 && <span className="studio-badge studio-badge--review">{blocking} must be fixed</span>}</h3>
        <CheckList checks={sorted} />
      </section>

      {readability}

      <section aria-label="Speed check">
        <h3 className="ed-panel-title">Speed</h3>
        {!speed ? <p className="studio-hint">Measuring what readers download…</p>
          : speed.length ? <CheckList checks={speed} />
          : <p className="studio-hint">No images or videos to slow this post down.</p>}
      </section>

      {linkHints}

      <LinkCheck links={links} results={linkResults} setResults={setLinkResults} onShow={onShowLink} />

      <details className="ed-advanced">
        <summary>Advanced</summary>
        <label className="studio-field">
          <span>Canonical URL</span>
          <input type="url" value={fields.canonicalUrl} placeholder="Only if this post first appeared elsewhere" onChange={(event) => set({ canonicalUrl: event.target.value })} />
        </label>
        <label className="ed-check-row">
          <input type="checkbox" checked={fields.noindex} onChange={(event) => set({ noindex: event.target.checked })} />
          Hide from search engines (noindex)
        </label>
      </details>
    </div>
  );
}
