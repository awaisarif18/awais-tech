"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";

/** "Get new posts by email": double opt-in through /api/newsletter. `bare` leaves out the title and text, for a place that has its own. */
export function NewsletterForm({ source, bare = false }: { source: string; bare?: boolean }) {
  const [state, setState] = useState<{ kind: "idle" | "busy" | "ok" | "error"; text?: string }>({ kind: "idle" });

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setState({ kind: "busy" });
    const response = await fetch("/api/newsletter", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: form.get("email"), company: form.get("company"), source }),
    }).catch(() => null);
    const data = await response?.json().catch(() => ({}));
    if (response?.ok) setState({ kind: "ok", text: data?.message ?? "Check your inbox for a confirmation link." });
    else setState({ kind: "error", text: data?.error ?? "That didn’t work. Check your connection and try again." });
  }

  return (
    <aside className={bare ? "newsletter-bare" : "newsletter-box"} aria-label="Get new posts by email">
      {!bare && <p className="newsletter-title">Get new posts by email</p>}
      {!bare && <p className="newsletter-lede">Practical notes on AI tools, RAG and automation, when a new post is out. No spam, unsubscribe in one click.</p>}
      {state.kind === "ok" ? (
        <p className="newsletter-done" role="status">{state.text}</p>
      ) : (
        <form className="newsletter-form" onSubmit={(event) => void submit(event)}>
          <label className="visually-hidden" htmlFor="newsletter-email">Email address</label>
          <input id="newsletter-email" type="email" name="email" required autoComplete="email" placeholder="you@example.com" maxLength={254} />
          {/* Hidden from people; bots fill it in. */}
          <input className="newsletter-trap" type="text" name="company" tabIndex={-1} autoComplete="off" aria-hidden="true" />
          <button className="action action--primary" disabled={state.kind === "busy"}>{state.kind === "busy" ? "Sending…" : "Subscribe"}</button>
        </form>
      )}
      {state.kind === "error" && <p className="newsletter-error" role="alert">{state.text}</p>}
      <p className="newsletter-fine">You’ll get one email to confirm. See the <Link href="/privacy">privacy page</Link> for what’s stored.</p>
    </aside>
  );
}
