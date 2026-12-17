"use client";

import { useRouter } from "next/navigation";
import { useActionState, useRef, useState } from "react";
import { removeMedia, saveAlt, type MediaActionState } from "./actions";

export type UploadResult = { id: string; url: string; width: number; height: number; alt: string };

/** Shared by the media page and the editor. */
export async function uploadImage(file: File, alt = ""): Promise<UploadResult> {
  const body = new FormData();
  body.set("file", file);
  body.set("alt", alt);
  const response = await fetch("/api/studio/media", { method: "POST", body });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error ?? "Upload failed.");
  return data as UploadResult;
}

export function MediaUploader() {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  return (
    <div className="studio-toolbar-row">
      {error && <span className="studio-alert studio-alert--error" role="alert">{error}</span>}
      <input
        ref={input}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={async (event) => {
          const files = [...(event.target.files ?? [])];
          event.target.value = "";
          setBusy(true);
          setError("");
          try {
            for (const file of files) await uploadImage(file);
          } catch (cause) {
            setError(cause instanceof Error ? cause.message : "Upload failed.");
          }
          setBusy(false);
          router.refresh();
        }}
      />
      <button type="button" className="studio-button studio-button--primary" disabled={busy} onClick={() => input.current?.click()}>
        {busy ? "Uploading…" : "Upload images"}
      </button>
    </div>
  );
}

export function MediaCard({ id, url, alt, width, height, bytes, uploader }: { id: string; url: string; alt: string; width: number; height: number; bytes: number; uploader: string | null }) {
  const [altState, altAction, altPending] = useActionState<MediaActionState, FormData>(saveAlt, {});
  const [deleteState, deleteAction, deletePending] = useActionState<MediaActionState, FormData>(removeMedia, {});
  const message = deleteState.error ?? altState.error ?? altState.ok;

  return (
    <figure className="media-card">
      {/* eslint-disable-next-line @next/next/no-img-element -- studio thumbnails */}
      <img src={url} alt={alt} width={width} height={height} loading="lazy" />
      <figcaption>
        <form action={altAction} className="studio-field">
          <input type="hidden" name="id" value={id} />
          <span>Alt text {!alt && <span className="studio-badge studio-badge--review">Missing</span>}</span>
          <textarea name="alt" rows={2} defaultValue={alt} maxLength={300} placeholder="Describe what the image shows" />
          <div className="studio-toolbar-row">
            <button className="studio-button" disabled={altPending}>Save</button>
            <button type="button" className="studio-button studio-button--ghost" onClick={() => navigator.clipboard.writeText(url)}>Copy URL</button>
          </div>
        </form>
        <form action={deleteAction} className="studio-toolbar-row" style={{ justifyContent: "space-between" }}>
          <input type="hidden" name="id" value={id} />
          <small className="studio-hint">{width}×{height} · {Math.round(bytes / 1024)} KB{uploader && ` · ${uploader}`}</small>
          <button className="studio-button studio-button--danger" disabled={deletePending}>Delete</button>
        </form>
        {message && <p className={`studio-alert ${deleteState.error || altState.error ? "studio-alert--error" : "studio-alert--ok"}`} role="status">{message}</p>}
      </figcaption>
    </figure>
  );
}
