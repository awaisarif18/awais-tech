"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useAnalyticsChoice } from "../analytics-preferences";
import { placeOf, type Place } from "../nav/horizons";
import { asks, wordFields } from "./asks";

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

/** Two fifths of the page are read, not counting the sunrise at the end. In a post: all but the last screens of its words. */
function readEnough() {
  const screen = window.innerHeight, scroll = window.scrollY;
  const sunrise = document.querySelector("[data-sunrise]")?.getBoundingClientRect().top;
  // Past the end: the page has asked already.
  if (sunrise !== undefined && sunrise < 0) return false;
  const words = document.querySelector("[data-minutes] .post-body");
  // The share links and the author come after the words, in the same column.
  const after = words?.querySelector(".share-links, .author-box");
  if (words) return (after?.getBoundingClientRect().top ?? words.getBoundingClientRect().bottom) < screen * 2.5;
  const end = sunrise === undefined ? document.documentElement.scrollHeight : sunrise + scroll;
  return scroll > (end - screen) * .4;
}

/** The visitor is typing, looking at a picture, or in another tab. */
function busy() {
  const field = document.activeElement?.matches(wordFields) ? document.activeElement.getBoundingClientRect() : null;
  return document.hidden || document.querySelector("dialog[open]") !== null || (field !== null && field.bottom > 0 && field.top < window.innerHeight);
}

/** The page's own booking button or form is on the screen, or just below it. */
const pageAsks = () => [...document.querySelectorAll(asks)].some((part) => {
  const { top, bottom } = part.getBoundingClientRect();
  return bottom > 0 && top < window.innerHeight * 1.15;
});

/** On a phone the question about analytics takes the lower part of the screen. Elsewhere there is room for both. */
const noRoom = () => window.matchMedia("(max-width: 767px)").matches;

/**
 * Barfi's manners: he comes once per visit, when enough of the page is read, and never in the way.
 * With ?barfi in the address he comes at once, whatever he remembers, to see how he looks on a page.
 */
export function BarfiVisit({ places }: { places: Record<string, Place> }) {
  const pathname = usePathname();
  const place = placeOf(pathname, places);
  const choice = useAnalyticsChoice();
  // The page he is on. On any other page he is gone.
  const [visit, setVisit] = useState<{ page: string; called: boolean } | null>(null);
  const answeredCall = useRef<string>(undefined);
  const here = visit?.page === pathname;

  useEffect(() => {
    if (here || !welcome(pathname, place)) return;
    const called = new URLSearchParams(window.location.search).has("barfi");
    if (called ? answeredCall.current === pathname : choice === undefined || stayingAway()) return;
    const opened = performance.now();
    let timer = 0;

    function consider() {
      timer = 0;
      if (!called) {
        if (!readEnough() || pageAsks()) return;
        if (performance.now() - opened < 4000 || busy() || (choice === null && noRoom())) return look();
      }
      stop();
      answeredCall.current = pathname;
      setVisit({ page: pathname, called });
    }
    // A few times a second while the page moves, and until he can come.
    function look() {
      timer ||= window.setTimeout(consider, 300);
    }
    function stop() {
      window.clearTimeout(timer);
      window.removeEventListener("scroll", look);
    }
    window.addEventListener("scroll", look, { passive: true });
    look();
    return stop;
  }, [choice, pathname, place, here]);

  if (!here) return null;
  const { called } = visit;
  // Sent off before he was here, he tries again later.
  return <Barfi place={place} called={called} onArrive={() => called || remember(false)} onAnswer={() => called || remember(true)} onGone={() => setVisit(null)} />;
}
