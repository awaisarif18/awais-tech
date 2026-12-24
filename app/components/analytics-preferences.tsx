"use client";

import dynamic from "next/dynamic";
import Script from "next/script";
import { useCallback, useState, useSyncExternalStore } from "react";
import styles from "./analytics-preferences.module.css";
import type { Choice } from "./snow/snow-question";
import { useTurn } from "./turns";

const SnowQuestion = dynamic(() => import("./snow/snow-question").then((module) => module.SnowQuestion), { ssr: false });

const storageKey = "awaisarif-analytics-consent";
const consentChanged = "analytics-consent-changed";
const analyticsOff = "ga-disable-G-1RP8HQJZEN";
let sessionChoice: Choice | null = null;

const tagManagerBootstrap = `
  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  gtag('consent', 'default', {
    analytics_storage: 'denied', ad_storage: 'denied',
    ad_user_data: 'denied', ad_personalization: 'denied'
  });
  gtag('consent', 'update', { analytics_storage: 'granted' });
  window.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
  var tag = document.createElement('script');
  tag.async = true;
  tag.src = 'https://www.googletagmanager.com/gtm.js?id=GTM-MDHMCHSD';
  document.head.appendChild(tag);
`;

function subscribe(listener: () => void) {
  function syncTabs(event: StorageEvent) {
    if (event.key === storageKey && event.oldValue === "allowed" && event.newValue !== "allowed") {
      stopAnalytics();
    }
    listener();
  }

  window.addEventListener(consentChanged, listener);
  window.addEventListener("storage", syncTabs);
  return () => {
    window.removeEventListener(consentChanged, listener);
    window.removeEventListener("storage", syncTabs);
  };
}

function readChoice() {
  try {
    const saved = window.localStorage.getItem(storageKey);
    return saved === "allowed" || saved === "declined" ? saved : null;
  } catch {
    return sessionChoice;
  }
}

function readServerChoice() {
  return undefined;
}

function saveChoice(choice: Choice) {
  sessionChoice = choice;
  try {
    window.localStorage.setItem(storageKey, choice);
  } catch {
    // The choice still applies during this page session if storage is unavailable.
  }
  window.dispatchEvent(new Event(consentChanged));
}

function stopAnalytics() {
  Reflect.set(window, analyticsOff, true);
  window.location.reload();
}

/** What the visitor chose: null until they do, undefined while the page starts. */
export const useAnalyticsChoice = () => useSyncExternalStore(subscribe, readChoice, readServerChoice);

/** The question itself is in snow/snow-question.tsx. It loads when it is asked, and waits while it is Barfi's turn. */
export function AnalyticsPreferences() {
  const choice = useAnalyticsChoice();
  const turn = useTurn();
  const [isOpen, setIsOpen] = useState(false);
  // An answer counts at once. The snow stays a moment longer for its ending.
  const [ending, setEnding] = useState<{ reload: boolean } | null>(null);
  const waiting = turn !== "question" && !isOpen && !ending;
  // Once asked, it only steps aside for Barfi.
  const [asked, setAsked] = useState(false);
  if (choice === null && !waiting && !asked) setAsked(true);

  const answer = (next: Choice) => {
    const reload = choice === "allowed" && next === "declined";
    if (reload) Reflect.set(window, analyticsOff, true);
    saveChoice(next);
    setEnding({ reload });
  };
  const finish = useCallback(() => {
    if (ending?.reload) return window.location.reload();
    setEnding(null);
    setIsOpen(false);
  }, [ending]);

  return (
    <>
      {choice === "allowed" && <Script id="portfolio-analytics">{tagManagerBootstrap}</Script>}
      <button type="button" className={styles.settings} aria-expanded={isOpen || (choice === null && !waiting)} onClick={() => setIsOpen(!isOpen)}>
        Analytics Preferences
      </button>
      {((choice === null && asked) || isOpen || ending) && <SnowQuestion waiting={waiting} byHand={isOpen} onAnswer={answer} onGone={finish} />}
    </>
  );
}
