"use client";

import { useState } from "react";

type LivePost = { id: string; title: string };

/** Archive a post, or change where an archived one sends its visitors. */
export function ArchivePanel({ archived, wasLive, livePosts, initialTarget, busy, onArchive }: {
  archived: boolean; wasLive: boolean; livePosts: LivePost[]; initialTarget: string | null; busy: boolean; onArchive: (target: string | null) => void;
}) {
  const known = livePosts.some((post) => post.id === initialTarget) ? initialTarget! : "";
  const [target, setTarget] = useState(known);
  const field = wasLive && (
    <label className="studio-field">
      <span>Send its visitors to</span>
      <select value={target} onChange={(event) => setTarget(event.target.value)}>
        <option value="">Nowhere (page not found)</option>
        {livePosts.map((post) => <option key={post.id} value={post.id}>{post.title || "Untitled"}</option>)}
      </select>
      <small>{archived && initialTarget && !known ? "The post you picked before isn’t live any more. Pick another." : "Keeps links and search traffic working. It stops when you restore this post."}</small>
    </label>
  );

  if (archived) {
    if (!field) return null;
    return (
      <div className="ed-review-box">
        {field}
        <button type="button" className="studio-button" disabled={busy || target === (initialTarget ?? "")} onClick={() => onArchive(target || null)}>Save</button>
      </div>
    );
  }
  return (
    <details className="ed-timeline">
      <summary>Archive this post</summary>
      <div className="ed-review-box" style={{ marginBlockStart: "0.6rem" }}>
        <p className="studio-hint">{wasLive ? "Takes it off the blog and out of your drafts" : "Moves it out of your drafts"} without deleting it. You can restore it any time.</p>
        {field}
        <button
          type="button"
          className="studio-button"
          disabled={busy}
          onClick={() => {
            if (window.confirm("Archive this post? You can restore it later.")) onArchive(target || null);
          }}
        >
          Archive
        </button>
      </div>
    </details>
  );
}
