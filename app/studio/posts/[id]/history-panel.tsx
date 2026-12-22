"use client";

import type { JSONContent } from "@tiptap/core";
import { diffArrays, diffWords } from "diff";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { nodeText } from "../../../lib/blog/content";
import { LocalTime } from "../../local-time";
import { getRevisionAction, listRevisionsAction } from "../actions";

type Revision = { id: string; createdAt: string; note: string; kind: "milestone" | "checkpoint"; editorName: string | null };
type RevisionData = {
  title: string; slug: string; excerpt: string; contentJson: JSONContent; seoTitle: string; seoDescription: string; focusKeyword: string;
  canonicalUrl: string; noindex: boolean; coverMediaId: string | null; tags: string[]; authorIds?: string[]; bylineId?: string | null; showOn?: string[];
};
export type CurrentPost = Omit<RevisionData, "tags"> & { tags: string[] };

/** One line of text per top-level block, so two versions can be compared block by block. */
function blocks(doc: JSONContent): string[] {
  const lines: string[] = [];
  for (const node of doc.content ?? []) {
    const attrs = node.attrs ?? {};
    switch (node.type) {
      case "heading": lines.push(`${"#".repeat(Number(attrs.level) || 2)} ${nodeText(node)}`); break;
      case "bulletList":
      case "orderedList": for (const item of node.content ?? []) lines.push(`• ${nodeText(item)}`); break;
      case "image": lines.push(`[Image] ${attrs.alt || "no alt text"}${attrs.title ? ` · ${attrs.title}` : ""}`); break;
      case "youtube": lines.push(`[Video] ${attrs.src}`); break;
      case "ctaButton": lines.push(`[Button] ${attrs.label} → ${attrs.href}`); break;
      case "faq": for (const item of (attrs.items as { question: string; answer: string }[] | undefined) ?? []) lines.push(`[FAQ] ${item.question} · ${item.answer}`); break;
      case "callout": lines.push(`[${attrs.tone ?? "note"}] ${nodeText(node)}`); break;
      case "table": for (const row of node.content ?? []) lines.push((row.content ?? []).map(nodeText).join(" | ")); break;
      case "horizontalRule": lines.push("———"); break;
      default: {
        const text = nodeText(node).trim();
        if (text) lines.push(node.type === "blockquote" ? `> ${text}` : node.type === "codeBlock" ? `\`${text}\`` : text);
      }
    }
  }
  return lines;
}

function Words({ before, after }: { before: string; after: string }) {
  return (
    <p className="hist-line hist-line--changed">
      {diffWords(before, after).map((part, index) => (
        part.added ? <ins key={index}>{part.value}</ins> : part.removed ? <del key={index}>{part.value}</del> : <span key={index}>{part.value}</span>
      ))}
    </p>
  );
}

function BodyDiff({ before, after }: { before: JSONContent; after: JSONContent }) {
  const parts = diffArrays(blocks(before), blocks(after));
  const out: ReactNode[] = [];
  for (let i = 0; i < parts.length; i += 1) {
    const part = parts[i];
    const next = parts[i + 1];
    if (part.removed && next?.added) {
      // Changed blocks: pair them up and highlight the words that differ.
      const pairs = Math.max(part.value.length, next.value.length);
      for (let j = 0; j < pairs; j += 1) {
        const a = part.value[j];
        const b = next.value[j];
        if (a !== undefined && b !== undefined) out.push(<Words key={`${i}-${j}`} before={a} after={b} />);
        else if (a !== undefined) out.push(<p key={`${i}-${j}`} className="hist-line hist-line--removed">{a}</p>);
        else out.push(<p key={`${i}-${j}`} className="hist-line hist-line--added">{b}</p>);
      }
      i += 1;
    } else if (part.removed || part.added) {
      for (const [j, line] of part.value.entries()) out.push(<p key={`${i}-${j}`} className={`hist-line hist-line--${part.added ? "added" : "removed"}`}>{line}</p>);
    } else {
      out.push(<p key={i} className="hist-line hist-line--same">{part.value.length} unchanged {part.value.length === 1 ? "block" : "blocks"}</p>);
    }
  }
  return <div className="hist-body">{out}</div>;
}

function fieldChanges(before: RevisionData, after: CurrentPost, authorNames: (ids: string[] | undefined) => string) {
  const rows: [string, string, string][] = [];
  const add = (label: string, a: string, b: string) => { if (a !== b) rows.push([label, a || "(empty)", b || "(empty)"]); };
  add("Title", before.title, after.title);
  add("URL", `/blog/${before.slug}`, `/blog/${after.slug}`);
  add("Excerpt", before.excerpt, after.excerpt);
  add("SEO title", before.seoTitle, after.seoTitle);
  add("Meta description", before.seoDescription, after.seoDescription);
  add("Focus keyword", before.focusKeyword, after.focusKeyword);
  add("Canonical URL", before.canonicalUrl, after.canonicalUrl);
  add("Hidden from search", before.noindex ? "Yes" : "No", after.noindex ? "Yes" : "No");
  add("Cover image", before.coverMediaId ? "An image" : "", after.coverMediaId ? (after.coverMediaId === before.coverMediaId ? "An image" : "A different image") : "");
  add("Tags", before.tags.join(", "), after.tags.join(", "));
  if (before.authorIds) add("Authors", authorNames(before.authorIds), authorNames(after.authorIds));
  if (before.showOn) add("Shown on pages", before.showOn.join(", "), (after.showOn ?? []).join(", "));
  return rows;
}

export function HistoryPanel({ postId, current, authorNames, canRestore, onRestore }: {
  postId: string;
  current: CurrentPost;
  authorNames: (ids: string[] | undefined) => string;
  canRestore: boolean;
  onRestore: (revisionId: string) => Promise<string | null>;
}) {
  const [revisions, setRevisions] = useState<Revision[] | null>(null);
  const [error, setError] = useState("");
  const [open, setOpen] = useState<{ revision: Revision; data: RevisionData } | null>(null);
  const [busy, setBusy] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    let cancelled = false;
    void listRevisionsAction(postId).then((result) => {
      if (cancelled) return;
      if (result.ok) setRevisions(result.revisions);
      else setError(result.error);
    });
    return () => { cancelled = true; };
  }, [postId]);

  useEffect(() => {
    if (open) dialog.current?.showModal();
  }, [open]);

  async function compare(revision: Revision) {
    setBusy(true);
    setError("");
    const result = await getRevisionAction(postId, revision.id);
    setBusy(false);
    if (!result.ok) return setError(result.error);
    setOpen({ revision, data: result.revision as RevisionData });
  }

  async function restore() {
    if (!open || !window.confirm("Restore this version? Your current text is kept in history, so you can come back to it.")) return;
    setBusy(true);
    const failure = await onRestore(open.revision.id);
    setBusy(false);
    if (failure) setError(failure);
  }

  const changes = open ? fieldChanges(open.data, current, authorNames) : [];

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

      <dialog ref={dialog} className="hist-dialog" onClose={() => setOpen(null)} aria-labelledby="hist-title">
        {open && (
          <div className="hist-dialog-inner">
            <header className="hist-dialog-head">
              <div>
                <h2 id="hist-title">{open.revision.note || "Saved version"}</h2>
                <p className="studio-hint"><LocalTime iso={open.revision.createdAt} /> · {open.revision.editorName ?? "Removed account"} · compared with the post as it is now</p>
              </div>
              <div className="studio-toolbar-row">
                {canRestore && <button type="button" className="studio-button studio-button--primary" disabled={busy} onClick={() => void restore()}>Restore this version</button>}
                <button type="button" className="studio-button" onClick={() => dialog.current?.close()}>Close</button>
              </div>
            </header>
            <p className="hist-legend"><del>Only in this version</del> <ins>Added since</ins></p>
            {changes.length > 0 && (
              <table className="studio-table hist-fields">
                <thead><tr><th>Field</th><th>This version</th><th>Now</th></tr></thead>
                <tbody>{changes.map(([label, before, after]) => <tr key={label}><td>{label}</td><td><del>{before}</del></td><td><ins>{after}</ins></td></tr>)}</tbody>
              </table>
            )}
            <h3>Body</h3>
            <BodyDiff before={open.data.contentJson} after={current.contentJson} />
          </div>
        )}
      </dialog>
    </div>
  );
}
