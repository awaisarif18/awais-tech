"use client";

import { useState, useTransition } from "react";
import { LocalTime } from "../local-time";
import { removeSubscriberAction } from "./actions";

type Row = { id: string; email: string; status: string; reason: string; source: string; createdAt: string; confirmedAt: string | null };

const reasons: Record<string, string> = { link: "used our link", resend: "from a newsletter", bounced: "address doesn’t work", complained: "marked as spam" };

export function SubscribersTable({ rows }: { rows: Row[] }) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [busy, startTransition] = useTransition();
  const [error, setError] = useState("");
  const visible = rows.filter((row) => (status === "all" || row.status === status) && row.email.includes(query.trim().toLowerCase()));

  return (
    <div style={{ display: "grid", gap: "0.75rem" }}>
      <div className="studio-toolbar-row">
        <input type="search" value={query} placeholder="Search emails" aria-label="Search emails" style={{ flex: "1 1 240px", inlineSize: "auto" }} onChange={(event) => setQuery(event.target.value)} />
        <select value={status} aria-label="Status" style={{ inlineSize: "auto" }} onChange={(event) => setStatus(event.target.value)}>
          <option value="all">All</option>
          <option value="active">Active</option>
          <option value="pending">Waiting for confirmation</option>
          <option value="unsubscribed">Unsubscribed</option>
        </select>
      </div>
      {error && <p className="studio-alert studio-alert--error" role="alert">{error}</p>}
      <div className="studio-card" style={{ padding: 0, overflowX: "auto" }}>
        <table className="studio-table">
          <thead><tr><th>Email</th><th>Status</th><th>Signed up</th><th>From</th><th><span className="visually-hidden">Actions</span></th></tr></thead>
          <tbody>
            {visible.map((row) => (
              <tr key={row.id}>
                <td>{row.email}</td>
                <td><span className={`studio-badge${row.status === "active" ? " studio-badge--published" : row.status === "pending" ? " studio-badge--review" : ""}`}>{row.status}</span>{row.status === "unsubscribed" && reasons[row.reason] && <div className="studio-hint">{reasons[row.reason]}</div>}</td>
                <td><LocalTime iso={row.createdAt} dateOnly /></td>
                <td className="studio-hint">{row.source || "—"}</td>
                <td>
                  <button
                    type="button"
                    className="studio-button studio-button--ghost"
                    disabled={busy}
                    onClick={() => {
                      if (window.confirm(`Remove ${row.email} from the list completely?`)) startTransition(async () => {
                        const result = await removeSubscriberAction(row.id);
                        setError(result.ok ? "" : `${row.email} wasn’t removed. ${result.error}`);
                      });
                    }}
                  >
                    Remove
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {visible.length === 0 && <p className="studio-empty">{rows.length ? "No subscribers match." : "No subscribers yet."}</p>}
      </div>
    </div>
  );
}
