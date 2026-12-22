"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { newsletterEmail, type NewsletterPost } from "../../../lib/newsletter-email";
import type { SendView } from "../../../lib/newsletter-send";
import { LocalTime } from "../../local-time";
import { checkSendAction, newsletterPanelAction, sendNewsletterAction, sendTestAction } from "../../newsletter/actions";

const people = (n: number) => `${n.toLocaleString()} ${n === 1 ? "subscriber" : "subscribers"}`;

/** "Email subscribers" on a live post: earlier sends, and a window to preview, test and send. */
export function NewsletterPanel({ postId, enabled, initialSends }: { postId: string; enabled: boolean; initialSends: SendView[] }) {
  const [sends, setSends] = useState(initialSends);
  const [open, setOpen] = useState<{ post: NewsletterPost; active: number; testTo: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const real = sends.filter((send) => send.status !== "failed");

  async function show() {
    setBusy(true);
    setError("");
    const result = await newsletterPanelAction(postId);
    setBusy(false);
    if (!result.ok) return setError(result.error);
    setSends(result.sends);
    setOpen({ post: result.post, active: result.active, testTo: result.testTo });
  }

  async function check(id: string) {
    setBusy(true);
    setError("");
    const result = await checkSendAction(id, postId);
    setBusy(false);
    if (!result.ok) return setError(result.error);
    setSends(result.sends);
  }

  return (
    <div className="ed-review-box ed-newsletter">
      <strong>Newsletter</strong>
      {sends.map((send) => (
        <div key={send.id} className="studio-hint">
          {send.status === "sent" && <>Sent <LocalTime iso={send.sentAt ?? send.createdAt} /> to {people(send.recipients)}.</>}
          {send.status === "failed" && <>Failed <LocalTime iso={send.createdAt} />, nothing was sent. {send.error}</>}
          {send.status === "sending" && (
            <>
              <span style={{ color: "var(--studio-warn)" }}>Resend didn’t confirm the send from <LocalTime iso={send.createdAt} />. It may have gone out.</span>{" "}
              <button type="button" className="studio-button" disabled={busy} onClick={() => void check(send.id)}>Check now</button>
            </>
          )}
        </div>
      ))}
      {enabled ? (
        <button type="button" className="studio-button" disabled={busy || sends.some((send) => send.status === "sending")} onClick={() => void show()}>
          {real.length ? "Send again…" : "Email subscribers…"}
        </button>
      ) : <small className="studio-hint">Sending to subscribers isn’t set up on this server yet.</small>}
      {error && <p className="studio-alert studio-alert--error" role="alert">{error}</p>}
      {open && (
        <SendDialog
          postId={postId}
          {...open}
          seenSends={real.length}
          onClose={() => setOpen(null)}
          onSent={setSends}
        />
      )}
    </div>
  );
}

function SendDialog({ postId, post, active, testTo, seenSends, onClose, onSent }: {
  postId: string; post: NewsletterPost; active: number; testTo: string; seenSends: number; onClose: () => void; onSent: (sends: SendView[]) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [subject, setSubject] = useState(post.title.slice(0, 150));
  const [note, setNote] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState<"test" | "send" | null>(null);
  const [message, setMessage] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const preview = useMemo(() => newsletterEmail(post, note, "#").html, [post, note]);

  useEffect(() => dialog.current?.showModal(), []);

  async function test() {
    setBusy("test");
    setMessage(null);
    const result = await sendTestAction(postId, { subject, note });
    setBusy(null);
    setMessage(result.ok ? { kind: "ok", text: `Test sent to ${testTo}.` } : { kind: "error", text: result.error });
  }

  async function send() {
    setBusy("send");
    setMessage(null);
    const result = await sendNewsletterAction(postId, { subject, note, seenSends });
    setBusy(null);
    setConfirming(false);
    if (!result.ok) return setMessage({ kind: "error", text: result.error });
    onSent(result.sends);
    onClose();
  }

  return (
    <dialog
      ref={dialog}
      className="import-dialog newsletter-dialog"
      aria-labelledby="newsletter-title"
      onClose={onClose}
      onCancel={(event) => {
        if (busy) event.preventDefault();
      }}
    >
      <div className="import-form">
        <h2 id="newsletter-title">Email subscribers</h2>
        {seenSends > 0 && <p className="studio-alert studio-alert--error">This post was already emailed{seenSends > 1 ? ` ${seenSends} times` : ""}. Subscribers would get it again.</p>}
        <div className="newsletter-dialog-grid">
          <div style={{ display: "grid", gap: "1rem", alignContent: "start" }}>
            <label className="studio-field">
              <span>Subject</span>
              <input type="text" value={subject} maxLength={150} onChange={(event) => setSubject(event.target.value)} />
            </label>
            <label className="studio-field">
              <span>Note above the post (optional)</span>
              <textarea rows={5} value={note} maxLength={2000} placeholder="Hi, I wrote about…" onChange={(event) => setNote(event.target.value)} />
              <small>Leave an empty line between paragraphs.</small>
            </label>
            <button type="button" className="studio-button" disabled={busy !== null || !subject.trim()} onClick={() => void test()}>{busy === "test" ? "Sending…" : "Send a test to me"}</button>
          </div>
          <label className="studio-field">
            <span>Preview</span>
            {/* Scripts stay off. Same-origin lets the cover load on localhost. */}
            <iframe title="Email preview" sandbox="allow-same-origin" srcDoc={preview} />
          </label>
        </div>
        {message && <p className={`studio-alert studio-alert--${message.kind}`} role="status">{message.text}</p>}
        <div className="studio-toolbar-row">
          {confirming ? (
            <>
              <strong>Send “{subject.trim()}” to {people(active)} now? It can’t be undone.</strong>
              <button type="button" className="studio-button studio-button--primary" disabled={busy !== null} onClick={() => void send()}>{busy === "send" ? "Sending…" : "Yes, send it"}</button>
              <button type="button" className="studio-button studio-button--ghost" disabled={busy !== null} onClick={() => setConfirming(false)}>Go back</button>
            </>
          ) : (
            <>
              <button type="button" className="studio-button studio-button--primary" disabled={busy !== null || !subject.trim() || active === 0} onClick={() => setConfirming(true)}>
                {active === 0 ? "No active subscribers yet" : `${seenSends ? "Send again" : "Send"} to ${people(active)}`}
              </button>
              <button type="button" className="studio-button studio-button--ghost" disabled={busy !== null} onClick={() => dialog.current?.close()}>Close</button>
            </>
          )}
        </div>
      </div>
    </dialog>
  );
}
