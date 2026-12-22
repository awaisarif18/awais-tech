"use client";

import type { JSONContent } from "@tiptap/core";
import { diffArrays, diffWords } from "diff";
import { useEffect, useRef, type ReactNode } from "react";
import { nodeText } from "../../../lib/blog/content";

export type PostVersion = {
  title: string; slug: string; excerpt: string; contentJson: JSONContent; seoTitle: string; seoDescription: string; focusKeyword: string;
  canonicalUrl: string; noindex: boolean; coverMediaId: string | null; coverFocus?: string; tags: string[]; authorIds?: string[]; bylineId?: string | null; showOn?: string[]; nextPostId?: string | null; seriesName?: string; seriesPart?: number | null;
};

const wrap: Record<string, string> = { bold: "**", italic: "*", strike: "~~", code: "`", underline: "__" };

/** Text with its links and formatting written out, so changing only a link's address still shows. */
function rich(node: JSONContent): string {
  if (node.type !== "text") return node.content ? node.content.map(rich).join("") : nodeText(node);
  let text = node.text ?? "";
  let href = "";
  for (const mark of node.marks ?? []) {
    if (mark.type === "link") href = String(mark.attrs?.href ?? "");
    else if (wrap[mark.type]) text = wrap[mark.type] + text + wrap[mark.type];
  }
  return href ? `[${text}](${href})` : text;
}

function imageLine({ attrs = {} }: JSONContent) {
  return `${attrs.alt || "no alt text"}${attrs.title ? ` · ${attrs.title}` : ""} (${String(attrs.src ?? "missing").split("/").at(-1)})${attrs.size ? ` · ${attrs.size} width` : ""}${attrs.href ? ` → ${attrs.href}` : ""}`;
}

/** One line of text per top-level block, so two versions can be compared block by block. */
function blocks(doc: JSONContent): string[] {
  const lines: string[] = [];
  for (const node of doc.content ?? []) {
    const attrs = node.attrs ?? {};
    switch (node.type) {
      case "heading": lines.push(`${"#".repeat(Number(attrs.level) || 2)} ${rich(node)}`); break;
      case "bulletList":
      case "orderedList": for (const item of node.content ?? []) lines.push(`${node.type === "bulletList" ? "•" : "1."} ${rich(item)}`); break;
      case "image": lines.push(`[Image] ${imageLine(node)}`); break;
      case "gallery": for (const [index, image] of (node.content ?? []).entries()) lines.push(`[Gallery${attrs.size ? `, ${attrs.size}` : ""}, image ${index + 1}] ${imageLine(image)}`); break;
      case "youtube": lines.push(`[Video] ${attrs.src}`); break;
      case "ctaButton": lines.push(`[Button] ${attrs.label} → ${attrs.href}${attrs.variant === "secondary" ? " (dark)" : ""}`); break;
      case "faq": for (const item of (attrs.items as { question: string; answer: string }[] | undefined) ?? []) lines.push(`[FAQ] ${item.question} · ${item.answer}`); break;
      case "callout": lines.push(`[${attrs.tone ?? "note"}] ${rich(node)}`); break;
      case "table": for (const row of node.content ?? []) lines.push((row.content ?? []).map(rich).join(" | ")); break;
      case "horizontalRule": lines.push("———"); break;
      default: {
        const text = rich(node).trim();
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

const bodyParts = (before: JSONContent, after: JSONContent) => diffArrays(blocks(before), blocks(after));

function BodyDiff({ parts }: { parts: ReturnType<typeof bodyParts> }) {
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

function fieldChanges(before: PostVersion, after: PostVersion, names: Names) {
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
  if (before.coverFocus && after.coverFocus && before.coverMediaId === after.coverMediaId) {
    const spot = (focus: string) => focus.replace(/^(\d+) (\d+)$/, "$1% across, $2% down");
    add("Cover focus point", spot(before.coverFocus), spot(after.coverFocus));
  }
  add("Tags", before.tags.join(", "), after.tags.join(", "));
  if (before.authorIds) add("Authors", names.authors(before.authorIds), names.authors(after.authorIds));
  if (before.showOn) add("Shown on pages", before.showOn.join(", "), (after.showOn ?? []).join(", "));
  const series = (version: PostVersion) => (version.seriesName ? `${version.seriesName}${version.seriesPart ? `, part ${version.seriesPart}` : ""}` : "");
  if (before.seriesName !== undefined) add("Series", series(before), series(after));
  if (before.nextPostId !== undefined) add("Continue reading", names.post(before.nextPostId), names.post(after.nextPostId));
  return rows;
}

/** How to write out ids that people know by name. */
export type Names = { authors: (ids: string[] | undefined) => string; post: (id: string | null | undefined) => string };

/** Two versions of a post side by side: settings in a table, then the body with changed words marked. */
export function CompareDialog({ title, subtitle, before, after, labels, names, actions, onClose }: {
  title: string; subtitle: ReactNode; before: PostVersion; after: PostVersion;
  /** Column headings, then what the removed and added colours mean. */
  labels: { before: string; after: string; removed: string; added: string };
  names: Names; actions?: ReactNode; onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => dialog.current?.showModal(), []);
  const changes = fieldChanges(before, after, names);
  const parts = bodyParts(before.contentJson, after.contentJson);
  const sameBody = parts.every((part) => !part.added && !part.removed);

  return (
    <dialog ref={dialog} className="hist-dialog" onClose={onClose} aria-labelledby="compare-title">
      <div className="hist-dialog-inner">
        <header className="hist-dialog-head">
          <div>
            <h2 id="compare-title">{title}</h2>
            <p className="studio-hint">{subtitle}</p>
          </div>
          <div className="studio-toolbar-row">
            {actions}
            <button type="button" className="studio-button" onClick={() => dialog.current?.close()}>Close</button>
          </div>
        </header>
        {changes.length === 0 && sameBody ? <p>No differences found.</p> : (
          <>
            <p className="hist-legend"><del>{labels.removed}</del> <ins>{labels.added}</ins></p>
            {changes.length > 0 && (
              <table className="studio-table hist-fields">
                <thead><tr><th>Field</th><th>{labels.before}</th><th>{labels.after}</th></tr></thead>
                <tbody>{changes.map(([label, a, b]) => <tr key={label}><td>{label}</td><td><del>{a}</del></td><td><ins>{b}</ins></td></tr>)}</tbody>
              </table>
            )}
            <h3>Body</h3>
            {sameBody ? <p className="studio-hint">The text is the same.</p> : <BodyDiff parts={parts} />}
          </>
        )}
      </div>
    </dialog>
  );
}
