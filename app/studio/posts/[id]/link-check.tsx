"use client";

import { CircleCheck, CircleHelp, CircleX, TriangleAlert } from "lucide-react";
import { useState } from "react";
import type { LinkResult } from "../../../lib/studio/links";

const icons = {
  ok: <CircleCheck size={16} aria-label="Works" />,
  moved: <TriangleAlert size={16} aria-label="Moved" />,
  unknown: <CircleHelp size={16} aria-label="Not sure" />,
  broken: <CircleX size={16} aria-label="Broken" />,
};
const tones = { ok: "pass", moved: "warn", unknown: "unknown", broken: "fail" } as const;
const order = { broken: 0, moved: 1, unknown: 2, ok: 3 };
const batchSize = 8;

/** Results stay while the editor is open, so switching tabs doesn't lose them. */
export type LinkResults = Record<string, LinkResult>;

/** Opens every link in the post from the server and lists the ones that need a look. */
export function LinkCheck({ links, results, setResults, onShow }: {
  links: string[]; results: LinkResults; setResults: (update: (current: LinkResults) => LinkResults) => void; onShow: (href: string) => void;
}) {
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [error, setError] = useState("");
  const checked = links.flatMap((href) => results[href] ?? []);
  const fresh = links.length - checked.length;
  const listed = checked.filter((result) => result.status !== "ok").sort((a, b) => order[a.status] - order[b.status]);
  const working = checked.length - listed.length;

  async function run() {
    setError("");
    setProgress({ done: 0, total: links.length });
    try {
      for (let i = 0; i < links.length; i += batchSize) {
        const response = await fetch("/api/studio/check-links", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ links: links.slice(i, i + batchSize) }),
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error);
        setResults((current) => ({ ...current, ...Object.fromEntries((data.results as LinkResult[]).map((result) => [result.href, result])) }));
        setProgress({ done: Math.min(links.length, i + batchSize), total: links.length });
      }
    } catch (failure) {
      setError(failure instanceof Error && failure.message ? failure.message : "The check stopped. Try again.");
    }
    setProgress(null);
  }

  return (
    <section aria-label="Link check">
      <h3 className="ed-panel-title">Links</h3>
      {links.length === 0 ? <p className="studio-hint">This post has no links yet.</p> : (
        <div style={{ display: "grid", gap: "0.6rem" }}>
          {listed.length > 0 && (
            <ul className="ed-checks">
              {listed.map((result) => (
                <li key={result.href} className={`ed-check ed-check--${tones[result.status]}`}>
                  {icons[result.status]}
                  <span>
                    <span className="link-check-href">{result.href}</span>
                    <small>{result.note}</small>
                    <span className="link-check-actions">
                      <button type="button" onClick={() => onShow(result.href)}>Show in post</button>
                      {!result.href.startsWith("mailto:") && <a href={result.href} target="_blank" rel="noreferrer">Open ↗</a>}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          )}
          {checked.length > 0 && (
            <p className="studio-hint" role="status">
              {working} of {checked.length} checked {checked.length === 1 ? "link works" : "links work"}.{fresh > 0 && ` ${fresh} not checked yet.`}
            </p>
          )}
          {error && <p className="studio-alert studio-alert--error" role="alert">{error}</p>}
          <button type="button" className="studio-button" disabled={progress !== null} onClick={() => void run()}>
            {progress ? `Checking ${progress.done} of ${progress.total}…` : `${checked.length ? "Check again" : "Check"} (${links.length} ${links.length === 1 ? "link" : "links"})`}
          </button>
        </div>
      )}
    </section>
  );
}
