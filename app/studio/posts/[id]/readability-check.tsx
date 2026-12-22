"use client";

import { CircleCheck, TriangleAlert } from "lucide-react";
import { longParagraph, longSentence, type LongPart } from "./readability";

const shown = 6;
const start = (text: string) => (text.length > 70 ? `${text.slice(0, 70).trimEnd()}…` : text);

export function ReadabilityCheck({ parts, highlighted, onHighlight, onShow }: {
  parts: LongPart[]; highlighted: boolean; onHighlight: (on: boolean) => void; onShow: (part: LongPart) => void;
}) {
  return (
    <section aria-label="Readability" style={{ display: "grid", gap: "0.6rem" }}>
      <h3 className="ed-panel-title">Readability</h3>
      <ul className="ed-checks">
        {parts.length === 0 && (
          <li className="ed-check ed-check--pass"><CircleCheck size={16} aria-label="Pass" /><span>No very long sentences or paragraphs</span></li>
        )}
        {parts.slice(0, shown).map((part) => (
          <li key={`${part.kind}-${part.from}`} className="ed-check ed-check--warn">
            <TriangleAlert size={16} aria-label="Warning" />
            <span>
              {part.kind === "sentence" ? "Sentence" : "Paragraph"} of {part.words} words
              <small>{start(part.text)}</small>
              <span className="link-check-actions"><button type="button" onClick={() => onShow(part)}>Show in post</button></span>
            </span>
          </li>
        ))}
      </ul>
      {parts.length > shown && <p className="studio-hint">And {parts.length - shown} more. Turn on the highlights to see them all.</p>}
      <label className="ed-check-row">
        <input type="checkbox" checked={highlighted} onChange={(event) => onHighlight(event.target.checked)} />
        Highlight them in the text
      </label>
      <p className="studio-hint">Sentences over {longSentence} words and paragraphs over {longParagraph}. These are suggestions and never block publishing.</p>
    </section>
  );
}
