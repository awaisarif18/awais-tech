"use client";

import type { KeyboardEvent, PointerEvent } from "react";
import { cardRatio, centreFocus, cleanFocus, focusPosition } from "../../../lib/blog/content";

const clamp = (value: number) => Math.min(100, Math.max(0, Math.round(value)));

/** Click or drag on the cover to choose the part that stays visible when cards crop it. */
export function CoverFocus({ cover, value, onChange }: { cover: { url: string; alt: string; width: number; height: number }; value: string; onChange: (focus: string) => void }) {
  const [x, y] = (cleanFocus(value) ?? centreFocus).split(" ").map(Number);
  // Within 3% of the card's shape, nothing worth choosing is cut off.
  const cropped = Math.abs(cover.width / cover.height / cardRatio - 1) > 0.03;
  // eslint-disable-next-line @next/next/no-img-element -- studio preview
  const card = <img src={cover.url} alt={cover.alt} style={{ objectPosition: focusPosition(value, cover) }} />;
  if (!cropped) return card;

  function place(event: PointerEvent<HTMLButtonElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    onChange(`${clamp(((event.clientX - box.left) / box.width) * 100)} ${clamp(((event.clientY - box.top) / box.height) * 100)}`);
  }

  function nudge(event: KeyboardEvent) {
    const step = ({ ArrowLeft: [-5, 0], ArrowRight: [5, 0], ArrowUp: [0, -5], ArrowDown: [0, 5] } as Record<string, [number, number]>)[event.key];
    if (!step) return;
    event.preventDefault();
    onChange(`${clamp(x + step[0])} ${clamp(y + step[1])}`);
  }

  return (
    <div className="ed-focus">
      <button
        type="button"
        className="ed-focus-image"
        aria-label={`Focus point: ${x}% across, ${y}% down. Use the arrow keys to move it.`}
        onKeyDown={nudge}
        onPointerDown={(event) => { event.currentTarget.setPointerCapture(event.pointerId); place(event); }}
        onPointerMove={(event) => { if (event.buttons) place(event); }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- studio preview */}
        <img src={cover.url} alt="" draggable={false} />
        <span aria-hidden="true" style={{ insetInlineStart: `${x}%`, insetBlockStart: `${y}%` }} />
      </button>
      <small>Click the part that should stay visible. Cards on the blog will show:</small>
      {card}
      {value !== centreFocus && <button type="button" className="studio-button studio-button--ghost" onClick={() => onChange(centreFocus)}>Back to the centre</button>}
    </div>
  );
}
