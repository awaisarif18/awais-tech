"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import type { SendView } from "../../lib/newsletter-send";
import { LocalTime } from "../local-time";
import { checkSendAction, refreshStatsAction, syncAction } from "./actions";

export function SyncButton() {
  const [busy, startTransition] = useTransition();
  const [message, setMessage] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  return (
    <>
      <button
        type="button"
        className="studio-button"
        disabled={busy}
        onClick={() => startTransition(async () => {
          const result = await syncAction();
          if (!result.ok) return setMessage({ kind: "error", text: result.error });
          const { active, added, updated, unsubscribed, removed } = result.report;
          const changes = [
            added && `${added} added`, updated && `${updated} updated`, unsubscribed && `${unsubscribed} had unsubscribed in Resend`,
            removed && `${removed} taken out because they aren’t on your list`,
          ].filter(Boolean);
          setMessage({ kind: "ok", text: `Resend matches your list: ${active} active. ${changes.length ? `Changes: ${changes.join(", ")}.` : "Nothing had to change."}` });
        })}
      >
        {busy ? "Syncing…" : "Sync with Resend"}
      </button>
      {message && <p className={`studio-alert studio-alert--${message.kind}`} role="status" style={{ flexBasis: "100%" }}>{message.text}</p>}
    </>
  );
}

export function SendsTable({ sends }: { sends: SendView[] }) {
  const [busy, startTransition] = useTransition();
  const [error, setError] = useState("");
  const run = (work: () => Promise<{ ok: true } | { ok: false; error: string }>) => startTransition(async () => {
    const result = await work();
    setError(result.ok ? "" : result.error);
  });

  return (
    <div className="studio-card" style={{ padding: 0, overflowX: "auto" }}>
      {error && <p className="studio-alert studio-alert--error" role="alert" style={{ margin: "1rem" }}>{error}</p>}
      <table className="studio-table">
        <thead><tr><th>Newsletter</th><th>Status</th><th>Results</th><th><span className="visually-hidden">Actions</span></th></tr></thead>
        <tbody>
          {sends.map((send) => (
            <tr key={send.id}>
              <td>
                {send.postId ? <Link href={`/studio/posts/${send.postId}`}><strong>{send.subject}</strong></Link> : <strong>{send.subject}</strong>}
                <div className="studio-hint"><LocalTime iso={send.sentAt ?? send.createdAt} />{send.sentBy && ` · by ${send.sentBy}`}</div>
              </td>
              <td>
                <span className={`studio-badge${send.status === "sent" ? " studio-badge--published" : " studio-badge--review"}`}>{send.status === "sending" ? "not confirmed" : send.status}</span>
                {send.error && <div className="studio-hint">{send.error}</div>}
              </td>
              <td>
                {send.status === "sent" && <div>Sent to {send.recipients.toLocaleString()}</div>}
                {send.stats && (
                  <div className="studio-hint">
                    {[
                      `${send.stats.delivered} delivered`,
                      send.stats.opened > 0 && `${send.stats.opened} opened`,
                      send.stats.clicked > 0 && `${send.stats.clicked} clicked`,
                      `${send.stats.unsubscribed} unsubscribed`,
                      `${send.stats.bounced} bounced`,
                      send.stats.complained > 0 && `${send.stats.complained} marked as spam`,
                    ].filter(Boolean).join(" · ")}
                    {" "}(checked <LocalTime iso={send.stats.checkedAt} />)
                  </div>
                )}
              </td>
              <td>
                {send.status === "sent" && <button type="button" className="studio-button studio-button--ghost" disabled={busy} onClick={() => run(() => refreshStatsAction(send.id))}>{send.stats ? "Refresh results" : "Get results"}</button>}
                {send.status === "sending" && <button type="button" className="studio-button" disabled={busy} onClick={() => run(() => checkSendAction(send.id, null))}>Check now</button>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {sends.length === 0 && <p className="studio-empty">Nothing sent yet. Open a live post in the editor and click “Email subscribers”.</p>}
    </div>
  );
}
