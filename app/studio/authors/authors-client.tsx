"use client";

import { useState, useTransition } from "react";
import { ProfileForm } from "../profile/profile-form";
import { deleteGuestAuthorAction, saveGuestAuthorAction } from "./actions";

type Guest = {
  id: string;
  displayName: string;
  jobTitle: string;
  bio: string;
  avatar: { id: string; url: string } | null;
  links: { website?: string; linkedin?: string; x?: string; github?: string };
  credits: number;
};

const empty = { displayName: "", jobTitle: "", bio: "", avatar: null, links: {} };

export function GuestAuthors({ guests }: { guests: Guest[] }) {
  const [editing, setEditing] = useState<string | "new" | null>(null);
  const [error, setError] = useState("");
  const [busy, startTransition] = useTransition();

  return (
    <div style={{ display: "grid", gap: "1rem" }}>
      <div className="studio-toolbar-row" style={{ justifyContent: "space-between" }}>
        <h2>Guest authors</h2>
        {editing !== "new" && <button type="button" className="studio-button studio-button--primary" onClick={() => setEditing("new")}>Add guest author</button>}
      </div>
      {error && <p className="studio-alert studio-alert--error" role="alert">{error}</p>}
      {editing === "new" && (
        <ProfileForm
          key="new"
          profile={empty}
          saveAction={saveGuestAuthorAction.bind(null, null)}
          heading="New guest author"
          intro="Someone outside the team, like a client or collaborator. They can be credited on posts but can’t sign in."
          submitLabel="Create guest author"
          onSaved={() => setEditing(null)}
        />
      )}
      {guests.length === 0 && editing !== "new" && <p className="studio-card studio-empty">No guest authors yet.</p>}
      {guests.map((guest) => (
        <div key={guest.id}>
          {editing === guest.id ? (
            <ProfileForm
              profile={guest}
              saveAction={saveGuestAuthorAction.bind(null, guest.id)}
              heading={`Edit ${guest.displayName}`}
              intro="Shown in the author box on posts that credit this guest, and on their author page."
              submitLabel="Save guest author"
              onSaved={() => setEditing(null)}
            />
          ) : (
            <div className="studio-card author-row">
              {guest.avatar ? (
                // eslint-disable-next-line @next/next/no-img-element -- studio thumbnail
                <img src={guest.avatar.url} alt="" />
              ) : <span className="author-row-initial" aria-hidden="true">{guest.displayName.slice(0, 1)}</span>}
              <div>
                <strong>{guest.displayName}</strong> <span className="studio-badge">guest</span>
                <div className="studio-hint">{guest.jobTitle || "No job title"} · credited on {guest.credits} post{guest.credits === 1 ? "" : "s"}</div>
              </div>
              <div className="studio-toolbar-row">
                <button type="button" className="studio-button" onClick={() => setEditing(guest.id)}>Edit</button>
                <button
                  type="button"
                  className="studio-button studio-button--danger"
                  disabled={busy || guest.credits > 0}
                  title={guest.credits ? "Remove them from their posts first" : undefined}
                  onClick={() => {
                    if (!window.confirm(`Delete ${guest.displayName}?`)) return;
                    startTransition(async () => {
                      const result = await deleteGuestAuthorAction(guest.id);
                      setError(result.ok ? "" : result.error ?? "Couldn’t delete.");
                    });
                  }}
                >
                  Delete
                </button>
              </div>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
