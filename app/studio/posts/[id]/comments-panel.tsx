"use client";

import { useEffect, useRef, useState } from "react";
import type { CommentView } from "../../../lib/studio/comments";
import { LocalTime } from "../../local-time";
import type { Range } from "./comment-marks";
import type { Comments, Thread } from "./use-comments";

const maxBody = 2000;

export function CommentsPanel({ comments, canChange, canSelect, onShow }: {
  comments: Comments;
  /** False on an archived post. */
  canChange: boolean;
  /** Selecting text to comment on needs an editable post. */
  canSelect: boolean;
  onShow: (range: Range) => void;
}) {
  const { threads, draft, active, error, refresh, rangeOf } = comments;
  // Someone else may have written something since the post was opened.
  useEffect(() => {
    void refresh();
  }, [refresh]);

  const place = (thread: Thread) => rangeOf(thread.id)?.from ?? -1;
  const open = threads.filter((thread) => !thread.resolvedAt).sort((a, b) => place(a) - place(b));
  const resolved = threads.filter((thread) => thread.resolvedAt);
  const card = (thread: Thread) => (
    <CommentThread key={thread.id} thread={thread} range={rangeOf(thread.id)} active={active === thread.id} comments={comments} canChange={canChange} onShow={onShow} />
  );

  return (
    <div className="ed-panel">
      <p className="studio-hint">Only people who can open this post in the studio see these.{canSelect && " To comment on part of the text, select it and choose Comment."}</p>
      {error && <p className="studio-alert studio-alert--error" role="alert">{error}</p>}
      {canChange && (
        <CommentForm
          key={draft ? `${draft.from}-${draft.to}` : "post"}
          label={draft ? "Comment on this text" : "Comment on the whole post"}
          quote={draft?.quote}
          focus={Boolean(draft)}
          busy={comments.busy}
          submit="Comment"
          onSubmit={comments.add}
          onCancel={draft ? comments.cancel : undefined}
        />
      )}
      {open.length > 0 ? <ol className="cm-list">{open.map(card)}</ol> : <p className="studio-hint">No open comments.</p>}
      {resolved.length > 0 && (
        <details className="cm-resolved">
          <summary>Resolved ({resolved.length})</summary>
          <ol className="cm-list">{resolved.map(card)}</ol>
        </details>
      )}
    </div>
  );
}

function CommentForm({ label, quote, focus, busy, submit, onSubmit, onCancel }: {
  label: string; quote?: string; focus?: boolean; busy: boolean; submit: string; onSubmit: (body: string) => Promise<boolean>; onCancel?: () => void;
}) {
  const [body, setBody] = useState("");
  const field = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    if (focus) field.current?.focus();
  }, [focus]);
  const send = async () => {
    if (body.trim() && !busy && await onSubmit(body)) setBody("");
  };
  return (
    <form className="cm-form" onSubmit={(event) => { event.preventDefault(); void send(); }}>
      {quote && <blockquote className="cm-quote">{quote}</blockquote>}
      <label className="studio-field">
        <span>{label}</span>
        <textarea
          ref={field}
          rows={quote || onCancel ? 3 : 2}
          value={body}
          maxLength={maxBody}
          onChange={(event) => setBody(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) { event.preventDefault(); void send(); }
            if (event.key === "Escape" && onCancel && !body.trim()) onCancel();
          }}
        />
      </label>
      {(body.trim() || onCancel) && (
        <div className="studio-toolbar-row">
          <button className="studio-button studio-button--primary" disabled={busy || !body.trim()}>{submit}</button>
          {onCancel && <button type="button" className="studio-button studio-button--ghost" onClick={onCancel}>Cancel</button>}
        </div>
      )}
    </form>
  );
}

function CommentThread({ thread, range, active, comments, canChange, onShow }: {
  thread: Thread; range: Range | null; active: boolean; comments: Comments; canChange: boolean; onShow: (range: Range) => void;
}) {
  const [replying, setReplying] = useState(false);
  const item = useRef<HTMLLIElement>(null);
  useEffect(() => {
    if (active) item.current?.scrollIntoView({ block: "nearest" });
  }, [active]);

  const remove = (comment: CommentView) => {
    const question = comment.id === thread.id && thread.replies.length ? "Delete this comment and its replies?" : "Delete this comment?";
    if (window.confirm(question)) void comments.remove(comment.id);
  };
  const text = (comment: CommentView) => (
    <div className="cm-comment" key={comment.id}>
      <p className="cm-meta"><strong>{comment.author ?? "Removed account"}</strong> · <LocalTime iso={comment.createdAt} /></p>
      <p className="cm-body">{comment.body}</p>
      {canChange && comment.canDelete && <button type="button" className="cm-link cm-link--danger" disabled={comments.busy} onClick={() => remove(comment)}>Delete</button>}
    </div>
  );

  return (
    <li ref={item} className={`cm-thread${active ? " is-active" : ""}`}>
      {thread.quote && (range ? (
        <button type="button" className="cm-quote" title="Show in the post" onClick={() => { comments.select(thread.id); onShow(range); }}>{thread.quote}</button>
      ) : (
        <div>
          <blockquote className={`cm-quote${thread.resolvedAt ? "" : " cm-quote--gone"}`}>{thread.quote}</blockquote>
          {!thread.resolvedAt && <p className="studio-hint">This text isn’t in the post any more.</p>}
        </div>
      ))}
      {text(thread)}
      {thread.replies.map(text)}
      {thread.resolvedAt && <p className="studio-hint">Resolved by {thread.resolvedBy ?? "a removed account"}, <LocalTime iso={thread.resolvedAt} /></p>}
      {canChange && (replying ? (
        <CommentForm label="Reply" focus busy={comments.busy} submit="Reply" onCancel={() => setReplying(false)} onSubmit={async (body) => { const ok = await comments.reply(thread.id, body); if (ok) setReplying(false); return ok; }} />
      ) : (
        <div className="studio-toolbar-row">
          {thread.resolvedAt
            ? <button type="button" className="studio-button" disabled={comments.busy} onClick={() => void comments.resolve(thread.id, false)}>Open again</button>
            : <button type="button" className="studio-button" disabled={comments.busy} onClick={() => void comments.resolve(thread.id, true)}>Resolve</button>}
          <button type="button" className="studio-button studio-button--ghost" onClick={() => setReplying(true)}>Reply</button>
        </div>
      ))}
    </li>
  );
}
