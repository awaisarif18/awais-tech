"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/** Formats a date in the viewer's own locale and time zone, after hydration. */
export function LocalTime({ iso, dateOnly = false }: { iso: string; dateOnly?: boolean }) {
  const text = useSyncExternalStore(
    subscribe,
    () => (dateOnly ? new Date(iso).toLocaleDateString() : new Date(iso).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })),
    () => "",
  );
  return <time dateTime={iso}>{text}</time>;
}
