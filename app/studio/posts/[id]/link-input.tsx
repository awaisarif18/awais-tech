"use client";

import { createContext, useContext, useId, useMemo, useState, type Ref } from "react";

/** `terms` are phrases that should link there (see link-hints.ts). */
export type LinkTarget = { href: string; label: string; kind: string; terms?: string[] };

/** Your own pages and live posts, for every link field in the editor. */
export const LinkTargets = createContext<LinkTarget[]>([]);

const wordsOf = (text: string) => text.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);

/** Every typed word must match. With nothing typed, pages that share words with the selected text come first. */
function search(targets: LinkTarget[], query: string, hint: string) {
  const words = wordsOf(query);
  if (words.length) {
    return targets.filter((target) => {
      const text = `${target.label} ${target.href} ${target.kind}`.toLowerCase();
      return words.every((word) => text.includes(word));
    }).slice(0, 8);
  }
  const hints = wordsOf(hint).filter((word) => word.length > 2);
  const score = (target: LinkTarget) => {
    const own = wordsOf(`${target.label} ${target.href}`);
    return hints.filter((word) => own.includes(word)).length;
  };
  return targets.map((target) => ({ target, score: score(target) })).sort((a, b) => b.score - a.score).slice(0, 8).map((item) => item.target);
}

/** A link field that searches your pages and posts as you type. Full addresses can still be pasted. */
export function LinkInput({ value, onChange, onPick, onEscape, onBlur, inputRef, autoFocus, placeholder, label, hint = "" }: {
  value: string;
  onChange: (value: string) => void;
  onPick: (href: string) => void;
  onEscape?: () => void;
  onBlur?: (value: string) => void;
  inputRef?: Ref<HTMLInputElement>;
  autoFocus?: boolean;
  placeholder?: string;
  label?: string;
  /** Text the link will be on, to suggest matching pages. */
  hint?: string;
}) {
  const targets = useContext(LinkTargets);
  const listId = useId();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const isAddress = /^(https?:|mailto:)/i.test(value.trim());
  const exact = targets.some((target) => target.href === value.trim());
  const matches = useMemo(() => (isAddress || exact ? [] : search(targets, value, hint)), [targets, value, hint, isAddress, exact]);
  const showing = open && matches.length > 0;

  function pick(target: LinkTarget) {
    setOpen(false);
    setActive(-1);
    onPick(target.href);
  }

  return (
    <span className="link-input">
      <input
        ref={inputRef}
        type="text"
        role="combobox"
        aria-expanded={showing}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={showing && active >= 0 ? `${listId}-${active}` : undefined}
        aria-label={label}
        autoComplete="off"
        autoFocus={autoFocus}
        value={value}
        placeholder={placeholder}
        onFocus={() => setOpen(true)}
        onBlur={(event) => {
          setOpen(false);
          setActive(-1);
          onBlur?.(event.target.value);
        }}
        onChange={(event) => {
          setOpen(true);
          setActive(-1);
          onChange(event.target.value);
        }}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            event.preventDefault();
            if (showing) setOpen(false);
            else onEscape?.();
          } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            if (!showing) return setOpen(true);
            const step = event.key === "ArrowDown" ? 1 : -1;
            setActive((current) => (current < 0 ? (step > 0 ? 0 : matches.length - 1) : (current + step + matches.length) % matches.length));
          } else if (event.key === "Enter" && showing && active >= 0) {
            event.preventDefault();
            pick(matches[active]);
          }
        }}
      />
      {showing && (
        <span id={listId} className="link-options" role="listbox" aria-label="Your pages and posts">
          {matches.map((target, index) => (
            // Mouse down, not click: a click would first blur the field and close the list.
            <span
              key={target.href}
              id={`${listId}-${index}`}
              role="option"
              aria-selected={index === active}
              className="link-option"
              onMouseDown={(event) => { event.preventDefault(); pick(target); }}
            >
              <span>{target.label}</span>
              <small>{target.kind} · {target.href}</small>
            </span>
          ))}
        </span>
      )}
    </span>
  );
}
