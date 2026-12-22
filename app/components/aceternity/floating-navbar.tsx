"use client";

// Adapted from https://ui.aceternity.com/registry/floating-navbar.json.
import { motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";

type NavLink = { label: string; href: string; hideInPhoneMenu?: boolean };

export function FloatingNav({ home, links }: { home: ReactNode; links: NavLink[] }) {
  const [visible, setVisible] = useState(false);
  const [focused, setFocused] = useState(false);
  const reduced = useReducedMotion();
  const shown = visible || focused;

  // Hidden over the hero so it never covers the name; visible after half a screen, or 5% of a shorter page.
  // Also checked on load and pageshow, because a restored scroll position can arrive without a scroll event.
  useEffect(() => {
    const update = () => {
      const range = document.documentElement.scrollHeight - window.innerHeight;
      setVisible(range > 0 && window.scrollY >= Math.min(range * .05, window.innerHeight / 2));
    };
    const timer = window.setTimeout(update);
    const events = ["scroll", "resize", "load", "pageshow"] as const;
    events.forEach((name) => window.addEventListener(name, update, { passive: true }));
    return () => {
      window.clearTimeout(timer);
      events.forEach((name) => window.removeEventListener(name, update));
    };
  }, []);

  return (
    <motion.nav
      className="floating-nav nav-glass"
      aria-label="Main"
      data-visible={shown}
      initial={false}
      animate={{ y: shown || reduced ? 0 : -90, opacity: shown ? 1 : 0 }}
      transition={{ duration: reduced || focused ? 0 : .2, ease: "easeOut" }}
      onFocusCapture={(event) => setFocused(event.target.matches(":focus-visible"))}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false);
      }}
    >
      <Link href="/" className="floating-nav-home" aria-label="Home">{home}</Link>
      {links.map(({ label, href, hideInPhoneMenu }) => (
        <Link key={href} href={href} className={`floating-nav-link${hideInPhoneMenu ? " floating-nav-wide" : ""}`}>{label}</Link>
      ))}
    </motion.nav>
  );
}
