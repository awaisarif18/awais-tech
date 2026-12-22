"use client";

import { useId, useRef } from "react";

export type SeriesOption = { name: string; parts: { id: string; title: string; part: number | null; label: string }[] };

const same = (a: string, b: string) => a.trim().replace(/\s+/g, " ").toLowerCase() === b.trim().replace(/\s+/g, " ").toLowerCase();

/** Puts the post in a series by name. The other parts are listed so the order is easy to check. */
export function SeriesField({ name, part, title, options, onChange }: {
  name: string; part: number | null; title: string; options: SeriesOption[]; onChange: (change: { seriesName: string; seriesPart: number | null }) => void;
}) {
  const listId = useId();
  // Follows the chosen series until someone types a number.
  const numbered = useRef(part !== null);
  const current = options.find((option) => same(option.name, name));
  const clash = current?.parts.find((other) => other.part === part);
  const rows = [...(current?.parts ?? []), { id: "this", title: title || "Untitled", part, label: "this post" }].sort((a, b) => (a.part ?? 100) - (b.part ?? 100));

  function rename(next: string) {
    if (!next.trim()) {
      numbered.current = false;
      return onChange({ seriesName: next, seriesPart: null });
    }
    const chosen = options.find((option) => same(option.name, next));
    const free = chosen ? Math.min(99, Math.max(0, ...chosen.parts.map((other) => other.part ?? 0)) + 1) : 1;
    onChange({ seriesName: next, seriesPart: numbered.current && part ? part : free });
  }

  return (
    <div className="studio-field ed-series">
      <label htmlFor={`${listId}-name`}>Series</label>
      <div>
        <input id={`${listId}-name`} type="text" list={listId} value={name} maxLength={80} placeholder="Not in a series" onChange={(event) => rename(event.target.value)} />
        {name.trim() && (
          <label>
            Part
            <input
              type="number" min={1} max={99} value={part ?? ""}
              onChange={(event) => {
                numbered.current = true;
                const value = Math.trunc(Number(event.target.value));
                onChange({ seriesName: name, seriesPart: value >= 1 && value <= 99 ? value : null });
              }}
            />
          </label>
        )}
      </div>
      <datalist id={listId}>{options.map((option) => <option key={option.name} value={option.name} />)}</datalist>
      {name.trim() && current && (
        <ol>
          {rows.map((row) => <li key={row.id}><span>{row.part ?? "–"}</span> {row.id === "this" ? <strong>{row.title}</strong> : row.title} <em>{row.label}</em></li>)}
        </ol>
      )}
      {clash && <small className="ed-series-clash">“{clash.title}” is also part {part}. Give one of them another number.</small>}
      <small>{name.trim() ? "Readers see “Part 1 of 2” and links to the other parts once two parts are live. Only live parts are counted." : "Pick a series, or type a name to start one."}</small>
    </div>
  );
}
