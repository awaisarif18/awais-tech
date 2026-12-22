"use client";

import { useEffect } from "react";
import { useAnalyticsChoice } from "../components/analytics-preferences";

const readingTime = 5_000;

/** Counts one view per tab, after 5 seconds on screen, and only for visitors who allowed analytics. */
export function ViewCounter({ slug }: { slug: string }) {
  const allowed = useAnalyticsChoice() === "allowed";
  useEffect(() => {
    if (!allowed) return;
    const key = `viewed:${slug}`;
    let timer = 0;
    const count = () => {
      try {
        if (window.sessionStorage.getItem(key)) return;
        window.sessionStorage.setItem(key, "1");
      } catch {
        return; // Without storage, every reload would count again.
      }
      void fetch("/api/views", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ slug }), keepalive: true }).catch(() => {});
    };
    const update = () => {
      window.clearTimeout(timer);
      if (document.visibilityState === "visible") timer = window.setTimeout(count, readingTime);
    };
    update();
    document.addEventListener("visibilitychange", update);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", update);
    };
  }, [allowed, slug]);
  return null;
}
