"use client";

import { FileUp } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { lastUsedFolder, rememberFolder } from "./media/media-client";

export const importReportKey = (postId: string) => `studio.import.${postId}`;

/** "Import Markdown" on the Posts page: a .md file or a .zip with its images becomes a new draft. */
export function ImportMarkdown({ folders }: { folders: { id: string; name: string }[] }) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [folderId, setFolderId] = useState("");
  const [choices, setChoices] = useState<string[] | null>(null);
  const [entry, setEntry] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open && !dialog.current?.open) dialog.current?.showModal();
    if (!open && dialog.current?.open) dialog.current.close();
  }, [open]);

  function start() {
    const remembered = lastUsedFolder();
    setFolderId(remembered && folders.some((folder) => folder.id === remembered) ? remembered : "");
    setFile(null);
    setChoices(null);
    setEntry("");
    setError("");
    setOpen(true);
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!file) return setError("Choose a file.");
    setBusy(true);
    setError("");
    const body = new FormData();
    body.set("file", file);
    if (folderId) body.set("folderId", folderId);
    if (entry) body.set("entry", entry);
    rememberFolder(folderId || null);
    const response = await fetch("/api/studio/import", { method: "POST", body }).catch(() => null);
    const data = await response?.json().catch(() => ({}));
    setBusy(false);
    if (response?.status === 409 && Array.isArray(data?.choose)) {
      setChoices(data.choose);
      setEntry(data.choose[0] ?? "");
      return;
    }
    if (!response?.ok) return setError(data?.error ?? "The import failed. Check your connection and try again.");
    window.sessionStorage.setItem(importReportKey(data.id), JSON.stringify(data.report));
    setOpen(false);
    router.push(`/studio/posts/${data.id}`);
  }

  return (
    <>
      <button type="button" className="studio-button" onClick={start}><FileUp size={16} aria-hidden="true" /> Import Markdown</button>
      <dialog ref={dialog} className="import-dialog" onClose={() => setOpen(false)} aria-labelledby="import-title">
        <form onSubmit={(event) => void submit(event)} className="import-form">
          <h2 id="import-title">Import Markdown</h2>
          <p className="studio-hint">A <code>.md</code> file becomes a new draft you can edit. To bring its images along, upload a <code>.zip</code> with the file and its image folder (a Notion export works as it is). Images from web addresses are downloaded into the media library.</p>
          <label className="studio-field">
            <span>File</span>
            <input type="file" accept=".md,.markdown,.mdown,.txt,.zip,text/markdown,text/plain,application/zip" required onChange={(event) => { setFile(event.target.files?.[0] ?? null); setChoices(null); setEntry(""); }} />
            <small>.md, .markdown or .txt up to 2 MB, or .zip up to 50 MB.</small>
          </label>
          {choices && (
            <fieldset className="import-choices">
              <legend>This zip has {choices.length} Markdown files. Which one?</legend>
              {choices.map((name) => (
                <label key={name}><input type="radio" name="entry" value={name} checked={entry === name} onChange={() => setEntry(name)} /> {name}</label>
              ))}
            </fieldset>
          )}
          <label className="studio-field">
            <span>Put its images in</span>
            <select value={folderId} onChange={(event) => setFolderId(event.target.value)}>
              <option value="">Unsorted</option>
              {folders.map((folder) => <option key={folder.id} value={folder.id}>{folder.name}</option>)}
            </select>
          </label>
          {error && <p className="studio-alert studio-alert--error" role="alert">{error}</p>}
          <div className="studio-toolbar-row">
            <button className="studio-button studio-button--primary" disabled={busy || !file}>{busy ? "Importing… (images can take a moment)" : choices ? "Import this file" : "Import"}</button>
            <button type="button" className="studio-button studio-button--ghost" onClick={() => setOpen(false)}>Cancel</button>
          </div>
        </form>
      </dialog>
    </>
  );
}
