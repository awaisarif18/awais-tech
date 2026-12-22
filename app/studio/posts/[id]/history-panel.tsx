"use client";

import { useEffect, useState } from "react";
import { LocalTime } from "../../local-time";
import { getRevisionAction, listRevisionsAction } from "../actions";
import { CompareDialog, type Names, type PostVersion } from "./compare";

type Revision = { id: string; createdAt: string; note: string; kind: "milestone" | "checkpoint"; editorName: string | null };

export function HistoryPanel({ postId, current, names, canRestore, onRestore }: {
  postId: string;
  current: PostVersion;
  names: Names;
  canRestore: boolean;
  onRestore: (revisionId: string) => Promise<string | null>;
}) {
  const [revisions, setRevisions] = useState<Revision[] | null>(null);
  const [error, setError] = useState("");
  const [open, setOpen] = useState<{ revision: Revision; data: PostVersion } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void listRevisionsAction(postId).then((result) => {
      if (cancelled) return;
      if (result.ok) setRevisions(result.revisions);
      else setError(result.error);
    });
    return () => { cancelled = true; };
  }, [postId]);

  async function compare(revision: Revision) {
    setBusy(true);
    setError("");
    const result = await getRevisionAction(postId, revision.id);
    setBusy(false);
    if (!result.ok) return setError(result.error);
    setOpen({ revision, data: result.revision as PostVersion });
  }

  async function restore() {
    if (!open || !window.confirm("Restore this version? Your current text is kept in history, so you can come back to it.")) return;
    setBusy(true);
    const failure = await onRestore(open.revision.id);
    setBusy(false);
    if (failure) setError(failure);
  }

  return (
    <div className="ed-panel">
      <p className="studio-hint">A version is kept at each step (submitted, published, restored) and every 10 minutes while someone edits.</p>
      {error && <p className="studio-alert studio-alert--error" role="alert">{error}</p>}
      {!revisions ? (
        !error && <p className="studio-hint">Loading…</p>
      ) : revisions.length === 0 ? (
        <p className="studio-hint">No saved versions yet.</p>
      ) : (
        <ol className="hist-list">
          {revisions.map((revision) => (
            <li key={revision.id} className={revision.kind === "milestone" ? "hist-item hist-item--milestone" : "hist-item"}>
              <div>
                <strong>{revision.note || "Saved"}</strong>
                <div className="studio-hint"><LocalTime iso={revision.createdAt} /> · {revision.editorName ?? "Removed account"}</div>
              </div>
              <button type="button" className="studio-button" disabled={busy} onClick={() => void compare(revision)}>Compare</button>
            </li>
          ))}
        </ol>
      )}

      {open && (
        <CompareDialog
          title={open.revision.note || "Saved version"}
          subtitle={<><LocalTime iso={open.revision.createdAt} /> · {open.revision.editorName ?? "Removed account"} · compared with the post as it is now</>}
          before={open.data}
          after={current}
          labels={{ before: "This version", after: "Now", removed: "Only in this version", added: "Added since" }}
          names={names}
          actions={canRestore && <button type="button" className="studio-button studio-button--primary" disabled={busy} onClick={() => void restore()}>Restore this version</button>}
          onClose={() => setOpen(null)}
        />
      )}
    </div>
  );
}
