"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { horizons, type Place } from "./horizons";
import styles from "./nav.module.css";

type NavLink = { label: string; href: string; hideInPhoneMenu?: boolean };
type Props = {
  home: ReactNode;
  links: NavLink[];
  /** Which pages have a traveller of their own, by address. */
  places: Record<string, Place>;
};

/** The drawing's size. It is stretched to the width of the bar; the traveller is not. */
const box = { width: 600, height: 24, ground: 20, rise: 11 };
const limit = (value: number) => Math.min(1, Math.max(0, value));

function placeOf(pathname: string, places: Props["places"]): Place {
  return places[pathname] ?? (pathname.startsWith("/blog") ? "lantern" : "moon");
}

/** The height of the horizon at a point from 0 to 1, in pixels from the top of the drawing. */
function heightAt(land: number[], x: number) {
  const at = limit(x) * (land.length - 1), index = Math.min(land.length - 2, Math.floor(at));
  return box.ground - box.rise * (land[index] + (land[index + 1] - land[index]) * (at - index));
}

const lineOf = (land: number[]) => land.map((_, index) => `${index ? "L" : "M"}${Math.round(index * box.width / (land.length - 1))} ${heightAt(land, index / (land.length - 1)).toFixed(1)}`).join("");

function Land({ place, lit }: { place: Place; lit?: boolean }) {
  const { land, color, hill, dotted } = horizons[place];
  const line = lineOf(land);
  return (
    <svg className={styles.land} viewBox={`0 0 ${box.width} ${box.height}`} preserveAspectRatio="none">
      {!lit && <path d={`${line}V${box.height}H0Z`} fill={hill} />}
      <path d={line} fill="none" stroke={lit ? color : "#64788b"} strokeWidth={lit ? 3 : 2} strokeDasharray={dotted ? "1 7" : undefined} strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

const Traveller = ({ place }: { place: Place }) => <svg width="44" height="34" viewBox="-22 -28 44 34">{horizons[place].traveller}</svg>;

/**
 * The menu. Its lower edge is a small horizon, and something from the page travels along it as you scroll.
 * It folds away to that horizon while you scroll down, and opens again when you scroll up, point at it or tab into it.
 */
export function HorizonNav({ home, links, places }: Props) {
  const pathname = usePathname();
  const onHome = pathname === "/";
  const place = placeOf(pathname, places);
  const nav = useRef<HTMLElement>(null);
  const rider = useRef<HTMLDivElement>(null);
  const last = useRef({ x: 0, y: 0 });
  // Where the scrolling last changed direction, or where the visitor opened the menu.
  const turned = useRef(0);
  // On the homepage the menu waits until the name has scrolled away.
  const [away, setAway] = useState(true);
  const [folded, setFolded] = useState(false);
  const [focused, setFocused] = useState(false);
  const [dawn, setDawn] = useState(false);
  const [minutes, setMinutes] = useState<number | null>(null);
  // The traveller of the page before this one drives off while the new one arrives.
  const [scene, setScene] = useState<{ now: Place; before: Place | null }>({ now: place, before: null });
  if (scene.now !== place) setScene({ now: place, before: scene.now });

  // Where the old traveller was, before the new page moves everything to its start.
  useLayoutEffect(() => {
    nav.current?.style.setProperty("--from-x", `${last.current.x.toFixed(1)}px`);
    nav.current?.style.setProperty("--from-y", `${last.current.y.toFixed(1)}px`);
  }, [scene]);

  useEffect(() => {
    const { land, leans } = horizons[place];
    const root = document.documentElement;
    // Measured only when the layout changes. Asking on every frame would make the browser lay out the page again while it scrolls.
    let width = 0, range = 1, screen = 1, start = 0, long = 1, time = 0, frame = 0, before = window.scrollY;
    turned.current = before;
    let sunrise: HTMLElement | null = null;

    function measure() {
      width = rider.current!.offsetWidth;
      screen = window.innerHeight;
      range = Math.max(1, root.scrollHeight - screen);
      const article = document.querySelector<HTMLElement>("[data-minutes]");
      const words = article?.querySelector<HTMLElement>(".post-body")?.getBoundingClientRect();
      time = words ? Number(article!.dataset.minutes) : 0;
      if (words) [start, long] = [words.top + window.scrollY, words.height];
      sunrise = document.querySelector<HTMLElement>("[data-sunrise]");
      ask();
    }

    function paint() {
      frame = 0;
      // Safari scrolls a little past both ends.
      const scroll = Math.min(range, Math.max(0, window.scrollY));
      let progress = scroll / range;
      if (time) {
        // In a post it shows how much is read: what has passed the lower part of the screen.
        progress = limit((scroll + screen * .75 - start) / long);
        setMinutes(Math.ceil(time * (1 - progress)));
      }
      const x = progress * width, y = heightAt(land, progress);
      const step = .012, slope = leans ? Math.atan2(heightAt(land, progress + step) - heightAt(land, progress - step), 2 * step * width) : 0;
      (rider.current!.firstElementChild as HTMLElement).style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${slope.toFixed(3)}rad)`;
      // The lit line is uncovered by a window that slides over it, so nothing is drawn again.
      const lit = nav.current!.querySelector<HTMLElement>(`.${styles.lit}`)!, hidden = width + 52 - (x + 26);
      lit.style.transform = `translateX(${(-hidden).toFixed(1)}px)`;
      (lit.firstElementChild as HTMLElement).style.transform = `translateX(${hidden.toFixed(1)}px)`;
      last.current = { x, y };

      setAway(onHome && scroll < screen / 2);
      const light = sunrise ? Number(sunrise.style.getPropertyValue("--p") || 0) : 0;
      setDawn(light > .6);
      // Folds after a little way down and opens after a little way up, so small movements change nothing.
      if ((scroll - before) * (before - turned.current) < 0) turned.current = before;
      if (scroll < 160 || light > .6 || turned.current - scroll > 40) setFolded(false);
      else if (scroll - turned.current > 60) setFolded(true);
      before = scroll;
    }
    function ask() {
      frame ||= requestAnimationFrame(paint);
    }

    measure();
    const resized = new ResizeObserver(measure);
    resized.observe(document.body);
    resized.observe(rider.current!);
    // A restored scroll position can arrive without a scroll event.
    const events = ["resize", "load", "pageshow"] as const;
    events.forEach((name) => window.addEventListener(name, measure));
    window.addEventListener("scroll", ask, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      resized.disconnect();
      events.forEach((name) => window.removeEventListener(name, measure));
      window.removeEventListener("scroll", ask);
      setMinutes(null);
    };
  }, [place, pathname, onHome]);

  const open = !folded || focused;
  function unfold() {
    turned.current = window.scrollY;
    setFolded(false);
  }
  return (
    <nav
      className={styles.nav}
      aria-label="Main"
      ref={nav}
      data-place={place}
      data-away={(onHome && away && !focused) || undefined}
      data-folded={!open || undefined}
      data-dawn={dawn || undefined}
      onPointerEnter={(event) => { if (event.pointerType === "mouse") unfold(); }}
      onClickCapture={(event) => {
        // Folded, a tap only opens it.
        if (open) return;
        event.preventDefault();
        event.stopPropagation();
        unfold();
      }}
      onFocusCapture={(event) => setFocused(event.target.matches(":focus-visible"))}
      onBlurCapture={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false); }}
    >
      <div className={styles.links}>
        <Link href="/" className={styles.home} aria-label="Home">{home}</Link>
        {links.map(({ label, href, hideInPhoneMenu }) => (
          <Link key={href} href={href} className={styles.link} data-wide={hideInPhoneMenu || undefined} aria-current={pathname === href ? "page" : pathname.startsWith(`${href}/`) ? "true" : undefined}>{label}</Link>
        ))}
      </div>
      <div className={styles.horizon} aria-hidden="true">
        <div className={styles.scenery} key={place}><Land place={place} /><div className={styles.lit}><Land place={place} lit /></div></div>
        <div className={styles.rider} ref={rider}>
          <div><div key={place} className={scene.before ? styles.arrives : undefined}><Traveller place={place} /></div></div>
          {scene.before && <div key={`${scene.before}-${place}`} className={styles.leaves}><Traveller place={scene.before} /></div>}
        </div>
        {minutes !== null && <p className={styles.minutes}>{minutes ? `${minutes} min left` : "Finished"}</p>}
      </div>
    </nav>
  );
}
