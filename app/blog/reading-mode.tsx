"use client";

import { Moon, Sun } from "lucide-react";
import { readingKey } from "./reading-script";

function toggle() {
  const { dataset } = document.documentElement;
  if (dataset.reading === "light") delete dataset.reading;
  else dataset.reading = "light";
  try {
    if (dataset.reading) window.localStorage.setItem(readingKey, dataset.reading);
    else window.localStorage.removeItem(readingKey);
  } catch {
    // The choice still applies until the page is reloaded.
  }
}

/** Switches the blog between dark and light. CSS shows the label that fits, and only pages with this button change. */
export function ReadingToggle() {
  return (
    <button type="button" className="reading-toggle" onClick={toggle}>
      <span className="reading-light"><Sun size={17} aria-hidden="true" /> Light mode</span>
      <span className="reading-dark"><Moon size={17} aria-hidden="true" /> Dark mode</span>
    </button>
  );
}
