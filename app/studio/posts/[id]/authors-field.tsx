"use client";

import { ArrowDown, ArrowUp, X } from "lucide-react";

export type AuthorOption = { id: string; name: string; isOwner: boolean; isGuest: boolean };

/** The credited authors, in order. The first is the lead: "By A, with B". */
export function AuthorsField({ value, options, onChange }: { value: string[]; options: AuthorOption[]; onChange: (ids: string[]) => void }) {
  const chosen = value.map((id) => options.find((option) => option.id === id) ?? { id, name: "Removed author", isOwner: false, isGuest: false });
  const available = options.filter((option) => !value.includes(option.id));
  const move = (index: number, by: -1 | 1) => {
    const next = [...value];
    [next[index], next[index + by]] = [next[index + by], next[index]];
    onChange(next);
  };

  return (
    <div className="studio-field">
      <span>Authors</span>
      <ol className="ed-authors">
        {chosen.map((author, index) => (
          <li key={author.id}>
            <span className="studio-badge">{index === 0 ? "Lead" : "with"}</span>
            <span className="ed-author-name">
              {author.name}
              {author.isOwner && <small> (site owner)</small>}
              {author.isGuest && <small> (guest)</small>}
            </span>
            <span className="ed-author-tools">
              <button type="button" aria-label={`Move ${author.name} up`} disabled={index === 0} onClick={() => move(index, -1)}><ArrowUp size={14} /></button>
              <button type="button" aria-label={`Move ${author.name} down`} disabled={index === chosen.length - 1} onClick={() => move(index, 1)}><ArrowDown size={14} /></button>
              <button type="button" aria-label={`Remove ${author.name}`} disabled={chosen.length === 1} onClick={() => onChange(value.filter((id) => id !== author.id))}><X size={14} /></button>
            </span>
          </li>
        ))}
      </ol>
      {value.length < 5 && available.length > 0 && (
        <select value="" aria-label="Add an author" onChange={(event) => { if (event.target.value) onChange([...value, event.target.value]); }}>
          <option value="">Add an author…</option>
          {available.map((option) => <option key={option.id} value={option.id}>{option.name}{option.isGuest ? " (guest)" : ""}</option>)}
        </select>
      )}
      <small>The page shows “By {chosen[0]?.name ?? "…"}{chosen.length > 1 ? `, with ${chosen.slice(1).map((author) => author.name).join(" and ")}` : ""}”. Guest authors are managed under Authors.</small>
    </div>
  );
}
