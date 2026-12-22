"use client";

import { Link2 } from "lucide-react";
import type { LinkHint } from "./link-hints";

export function LinkHintList({ hints, onShow, onAdd }: {
  hints: LinkHint[]; onShow: (place: { from: number; to: number }) => void; onAdd: (place: { from: number; to: number }, href: string) => void;
}) {
  return (
    <section aria-label="Pages to link to">
      <h3 className="ed-panel-title">Pages to link to</h3>
      {hints.length === 0 ? <p className="studio-hint">No suggestions. They come from your focus keyword and the words in the post.</p> : (
        <ul className="ed-checks">
          {hints.map(({ target, place }) => (
            <li key={target.href} className="ed-check ed-check--unknown">
              <Link2 size={16} aria-hidden="true" />
              <span>
                {target.label}
                <small>{target.kind} · {place ? <>Your text says “{place.text}”</> : "Fits your focus keyword. Mention it where it helps, then add a link."}</small>
                <span className="link-check-actions">
                  {place && <button type="button" onClick={() => onAdd(place, target.href)}>Add link</button>}
                  {place && <button type="button" onClick={() => onShow(place)}>Show in post</button>}
                  <a href={target.href} target="_blank" rel="noreferrer">Open ↗</a>
                </span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
