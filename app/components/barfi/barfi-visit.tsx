"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useAnalyticsChoice } from "../analytics-preferences";
import { placeOf, type Place } from "../nav/horizons";
import { asks } from "./asks";

/** Loaded only when he is on his way, so no page waits for him. */
const Barfi = dynamic(() => import("./barfi").then((module) => module.Barfi), { ssr: false });

const awayKey = "awaisarif-barfi-away-until";
const visitedKey = "awaisarif-barfi-visited";
const month = 30 * 24 * 60 * 60 * 1000;
// For browsers that don't let the site remember anything: until the page is loaded again.
let visited = false;

function stayingAway() {
  try {
    return visited || window.sessionStorage.getItem(visitedKey) !== null || Number(window.localStorage.getItem(awayKey)) > Date.now();
  } catch {
    return visited;
  }
}

function remember(answered: boolean) {
  visited = true;
  try {
    window.sessionStorage.setItem(visitedKey, "1");
    if (answered) window.localStorage.setItem(awayKey, String(Date.now() + month));
  } catch {
    // He still stays away until the page is loaded again.
  }
}

/** Pages he visits: the homepage, projects, services and posts. Not the lists of the blog, and not pages like Privacy. */
const welcome = (pathname: string, place: Place) => (place === "moon" ? pathname === "/" : place !== "lantern" || document.querySelector("[data-minutes]") !== null);

/** Half of the page is read, not counting the sunrise at the end. In a post: all of its words. */
function readEnough() {
  const screen = window.innerHeight, scroll = window.scrollY;
  const words = document.querySelector("[data-minutes] .post-body");
  // The share links and the author come after the words, in the same column.
  const after = words?.querySelector(".share-links, .author-box");
  if (words) return (after?.getBoundingClientRect().top ?? words.getBoundingClientRect().bottom) < screen;
  const sunrise = document.querySelector("[data-sunrise]");
  const end = sunrise ? sunrise.getBoundingClientRect().top + scroll : document.documentElement.scrollHeight;
  return scroll > (end - screen) / 2;
}

/** The visitor is typing or looking at a picture. */
const busy = () => document.querySelector("dialog[open]") !== null || (document.activeElement?.matches("input, textarea, select") ?? false);

/** The page's own booking button or form is on the screen, or about to be. */
const pageAsks = () => [...document.querySelectorAll(asks)].some((part) => {
  const { top, bottom } = part.getBoundingClientRect(), near = window.innerHeight / 2;
  return bottom > -near && top < window.innerHeight + near;
});

/** Barfi's manners: he comes once per visit, when the reader pauses after enough of the page, and never in the way. */
export function BarfiVisit({ places }: { places: Record<string, Place> }) {
  const pathname = usePathname();
  const place = placeOf(pathname, places);
  const choice = useAnalyticsChoice();
  // The page he is on. On any other page he is gone.
  const [page, setPage] = useState<string | null>(null);

  useEffect(() => {
    // The question about analytics comes first.
    if (!choice || stayingAway() || !welcome(pathname, place)) return;
    const opened = performance.now();
    let timer = 0;

    function consider() {
      if (!readEnough() || pageAsks()) return;
      if (busy() || performance.now() - opened < 6000) return pause(1500);
      stop();
      setPage(pathname);
    }
    function pause(ms: number) {
      window.clearTimeout(timer);
      timer = window.setTimeout(consider, ms);
    }
    const scrolled = () => pause(600);
    function stop() {
      window.clearTimeout(timer);
      window.removeEventListener("scroll", scrolled);
    }
    window.addEventListener("scroll", scrolled, { passive: true });
    return stop;
  }, [choice, pathname, place]);

  if (page !== pathname) return null;
  return <Barfi place={place} onArrive={() => remember(false)} onAnswer={() => remember(true)} onGone={() => setPage(null)} />;
}
