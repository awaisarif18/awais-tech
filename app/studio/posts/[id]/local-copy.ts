import type { JSONContent } from "@tiptap/core";
import type { EditorFields } from "./post-editor";

/* A copy of unsaved work in this browser, for when the server can't be reached. */

export type LocalCopy = { savedAt: number; baseVersion: number; fields: EditorFields; doc: JSONContent };

const prefix = "studio-copy:";
const keyFor = (userId: string, postId: string) => `${prefix}${userId}:${postId}`;
const maxAge = 30 * 24 * 60 * 60 * 1000;

/** Only what the editor can change. The editor's state also carries the post's id, version and status. */
export function editableFields(fields: EditorFields): EditorFields {
  const { title, slug, excerpt, seoTitle, seoDescription, focusKeyword, canonicalUrl, noindex, coverMediaId, coverFocus, tags, authorIds, nextPostId, showOn, seriesName = "", seriesPart = null } = fields;
  return { title, slug, excerpt, seoTitle, seoDescription, focusKeyword, canonicalUrl, noindex, coverMediaId, coverFocus, tags, authorIds, nextPostId, showOn, seriesName, seriesPart };
}

export function readCopy(userId: string, postId: string): LocalCopy | null {
  try {
    const copy = JSON.parse(window.localStorage.getItem(keyFor(userId, postId)) ?? "null") as LocalCopy | null;
    return copy && copy.doc?.type === "doc" && typeof copy.fields?.title === "string" ? copy : null;
  } catch {
    return null;
  }
}

/** False when the browser has no room or blocks storage. */
export function writeCopy(userId: string, postId: string, copy: Omit<LocalCopy, "savedAt">) {
  try {
    window.localStorage.setItem(keyFor(userId, postId), JSON.stringify({ ...copy, fields: editableFields(copy.fields), savedAt: Date.now() }));
    return true;
  } catch {
    return false;
  }
}

export function removeCopy(userId: string, postId: string) {
  try {
    window.localStorage.removeItem(keyFor(userId, postId));
  } catch { /* Nothing to remove when storage is blocked. */ }
}

/** Copies nobody came back for within a month. */
export function removeOldCopies() {
  try {
    for (const key of Object.keys(window.localStorage)) {
      if (!key.startsWith(prefix)) continue;
      const savedAt = Number((JSON.parse(window.localStorage.getItem(key) ?? "{}") as Partial<LocalCopy>).savedAt);
      if (!(Date.now() - savedAt < maxAge)) window.localStorage.removeItem(key);
    }
  } catch { /* Leave them. */ }
}

/** The same text can be stored slightly differently: key order, empty settings, spaces at the ends. */
function normal(value: unknown): unknown {
  if (typeof value === "string") return value.trim();
  if (Array.isArray(value)) return value.map(normal);
  if (!value || typeof value !== "object") return value;
  return Object.fromEntries(Object.entries(value).filter(([, item]) => item !== null && item !== undefined).sort(([a], [b]) => a.localeCompare(b)).map(([key, item]) => [key, normal(item)]));
}

export function sameContent(a: { fields: EditorFields; doc: JSONContent }, b: { fields: EditorFields; doc: JSONContent }) {
  const text = (value: typeof a) => JSON.stringify(normal({ fields: editableFields(value.fields), doc: value.doc }));
  return text(a) === text(b);
}
