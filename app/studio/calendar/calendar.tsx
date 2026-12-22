"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { useRef, useState, useSyncExternalStore } from "react";
import { reach } from "../posts/action-result";
import { reschedulePostAction } from "../posts/actions";
import { monthDays, onDay, sameDay } from "./days";

export type CalendarPost = { id: string; title: string; at: string; scheduled: boolean };

const subscribe = () => () => {};

/** Days depend on the viewer's time zone, so the calendar is drawn in the browser only. */
export function Calendar(props: { posts: CalendarPost[]; canMove: boolean }) {
  const mounted = useSyncExternalStore(subscribe, () => true, () => false);
  return mounted ? <Month {...props} /> : <p className="studio-hint">Loading…</p>;
}

function Month({ posts: initial, canMove }: { posts: CalendarPost[]; canMove: boolean }) {
  const [today] = useState(() => new Date());
  const [shown, setShown] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1));
  const [posts, setPosts] = useState(initial);
  // Not state: the first dragover can come before React has stored it, and then the drop is refused.
  const dragged = useRef<string | null>(null);
  const [over, setOver] = useState<string | null>(null);
  const [message, setMessage] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  const days = monthDays(shown.getFullYear(), shown.getMonth());
  const go = (months: number) => setShown(new Date(shown.getFullYear(), shown.getMonth() + months, 1));
  const inMonth = posts.filter((post) => { const at = new Date(post.at); return at.getFullYear() === shown.getFullYear() && at.getMonth() === shown.getMonth(); });
  const next = posts.filter((post) => post.scheduled).sort((a, b) => a.at.localeCompare(b.at))[0];

  async function move(id: string, day: Date) {
    const post = posts.find((item) => item.id === id);
    if (!post || sameDay(new Date(post.at), day)) return;
    const when = onDay(day, new Date(post.at));
    const time = when.toLocaleString([], { dateStyle: "medium", timeStyle: "short" });
    if (when <= new Date()) return setMessage({ kind: "error", text: `${time} has already passed, so the post stays where it was.` });
    const place = (at: string) => setPosts((current) => current.map((item) => (item.id === id ? { ...item, at } : item)));
    place(when.toISOString());
    setMessage(null);
    const result = await reach(() => reschedulePostAction(id, when.toISOString()));
    if (result.ok) return setMessage({ kind: "ok", text: `“${post.title}” now goes live on ${time}.` });
    place(post.at);
    setMessage({ kind: "error", text: result.error });
  }

  return (
    <>
      <div className="cal-bar">
        <h2>{shown.toLocaleDateString([], { month: "long", year: "numeric" })}</h2>
        {next && <span className="studio-hint">Next: <Link href={`/studio/posts/${next.id}`}>{next.title}</Link>, {new Date(next.at).toLocaleDateString([], { dateStyle: "medium" })}</span>}
        <button type="button" className="studio-button" aria-label="Previous month" onClick={() => go(-1)}><ChevronLeft size={16} aria-hidden="true" /></button>
        <button type="button" className="studio-button" onClick={() => setShown(new Date(today.getFullYear(), today.getMonth(), 1))}>Today</button>
        <button type="button" className="studio-button" aria-label="Next month" onClick={() => go(1)}><ChevronRight size={16} aria-hidden="true" /></button>
      </div>
      {message && <p className={`studio-alert studio-alert--${message.kind}`} role="status" style={{ marginBlockEnd: "0.9rem" }}>{message.text}</p>}
      <ol className="cal-week" aria-hidden="true">{days.slice(0, 7).map((day) => <li key={day.getDay()}>{day.toLocaleDateString([], { weekday: "short" })}</li>)}</ol>
      <ol className="cal-days">
        {days.map((day) => {
          const name = day.toDateString();
          const here = posts.filter((post) => sameDay(new Date(post.at), day)).sort((a, b) => a.at.localeCompare(b.at));
          const state = [here.length && "has-posts", day.getMonth() !== shown.getMonth() && "is-outside", sameDay(day, today) && "is-today", over === name && "is-over"].filter(Boolean).join(" ");
          return (
            <li
              key={name}
              className={`cal-day ${state}`}
              onDragOver={(event) => { if (dragged.current) { event.preventDefault(); setOver(name); } }}
              onDragLeave={() => setOver((current) => (current === name ? null : current))}
              onDrop={(event) => {
                event.preventDefault();
                setOver(null);
                if (dragged.current) void move(dragged.current, day);
                dragged.current = null;
              }}
            >
              <time dateTime={`${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, "0")}-${String(day.getDate()).padStart(2, "0")}`}>
                {day.getDate()}<span> {day.toLocaleDateString([], { weekday: "long" })}</span>
              </time>
              {here.map((post) => (
                <Link
                  key={post.id}
                  href={`/studio/posts/${post.id}`}
                  className={`cal-post${post.scheduled ? " cal-post--scheduled" : ""}`}
                  draggable={canMove && post.scheduled}
                  onDragStart={(event) => { event.dataTransfer.effectAllowed = "move"; dragged.current = post.id; }}
                  onDragEnd={() => { dragged.current = null; setOver(null); }}
                >
                  {post.title}
                  <small>{post.scheduled ? "Scheduled" : "Published"} · {new Date(post.at).toLocaleTimeString([], { timeStyle: "short" })}</small>
                </Link>
              ))}
            </li>
          );
        })}
      </ol>
      {inMonth.length === 0 && <p className="studio-hint" style={{ marginBlockStart: "0.75rem" }}>Nothing published or scheduled this month.</p>}
    </>
  );
}
