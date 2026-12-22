"use server";

import { getSchema, type JSONContent } from "@tiptap/core";
import { Node as PMNode } from "@tiptap/pm/model";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { cleanPostPages } from "../../content/post-pages";
import { templateContent } from "../../content/post-templates";
import { cleanFocus } from "../../lib/blog/content";
import { blogExtensions } from "../../lib/blog/extensions";
import { announcePosts } from "../../lib/blog/announce";
import { pagesWithPosts } from "../../lib/blog/refresh";
import {
  changeStatus, createPost, deletePost, duplicatePost, getLiveVersion, getRevision, listRevisions, PostError, publishPost, restoreRevision, savePost, setFeatured, type PostPatch, type StatusChange,
} from "../../lib/blog/posts";
import { logAudit } from "../../lib/studio/audit";
import { notifyReview, notifyWriter } from "../../lib/studio/notify";
import { convertPastedMarkdown, ImportError } from "../../lib/studio/import";
import { assertStudioUser, StudioAccessError } from "../../lib/studio/session";

export type ActionResult<T = object> = ({ ok: true } & T) | { ok: false; error: string; conflict?: boolean; signedOut?: boolean; /** Trying again later may work: the post itself wasn’t refused. */ retry?: boolean };

const schema = getSchema(blogExtensions());
const maxContentBytes = 1_500_000;

/** Rejects anything the editor schema doesn't allow, so stray HTML or node types never get stored. */
function cleanContent(value: unknown): JSONContent {
  if (!value || typeof value !== "object" || (value as JSONContent).type !== "doc") throw new PostError("The post content is invalid.");
  if (JSON.stringify(value).length > maxContentBytes) throw new PostError("The post is too large to save.");
  try {
    const node = PMNode.fromJSON(schema, value);
    node.check();
    return node.toJSON() as JSONContent;
  } catch (error) {
    console.warn("Rejected post content:", error instanceof Error ? error.message : error);
    throw new PostError("The post content contains something the editor doesn’t support.");
  }
}

function cleanPatch(raw: PostPatch): PostPatch {
  const text = (value: unknown, max: number) => (typeof value === "string" ? value.slice(0, max) : "");
  return {
    title: text(raw.title, 200),
    slug: text(raw.slug, 100),
    excerpt: text(raw.excerpt, 400),
    contentJson: cleanContent(raw.contentJson),
    seoTitle: text(raw.seoTitle, 120),
    seoDescription: text(raw.seoDescription, 300),
    focusKeyword: text(raw.focusKeyword, 80),
    canonicalUrl: text(raw.canonicalUrl, 300),
    noindex: raw.noindex === true,
    coverMediaId: typeof raw.coverMediaId === "string" && raw.coverMediaId ? raw.coverMediaId : null,
    coverFocus: cleanFocus(raw.coverFocus),
    tags: Array.isArray(raw.tags) ? raw.tags.filter((tag): tag is string => typeof tag === "string").slice(0, 8) : [],
    authorIds: Array.isArray(raw.authorIds) ? raw.authorIds.filter((id): id is string => typeof id === "string").slice(0, 5) : undefined,
    nextPostId: typeof raw.nextPostId === "string" && raw.nextPostId ? raw.nextPostId : null,
    showOn: Array.isArray(raw.showOn) ? cleanPostPages(raw.showOn) : undefined,
    seriesName: typeof raw.seriesName === "string" ? raw.seriesName.slice(0, 80) : undefined,
    seriesPart: Number.isInteger(raw.seriesPart) ? raw.seriesPart : null,
  };
}

/** The homepage, service pages and case studies are prebuilt: rebuild them when the live posts change. */
function refreshPostPages() {
  for (const path of pagesWithPosts) revalidatePath(path);
}

async function run<T extends object>(work: () => T | Promise<T>): Promise<ActionResult<T>> {
  try {
    return { ok: true, ...(await work()) };
  } catch (error) {
    if (error instanceof StudioAccessError) return { ok: false, error: "You were signed out. Sign in again in another tab, then save.", signedOut: true, retry: true };
    if (error instanceof PostError) return { ok: false, error: error.message, conflict: error.code === "conflict" };
    console.error("Studio action failed", error);
    return { ok: false, error: "Something went wrong on the server. Your changes are still in this tab.", retry: true };
  }
}

export async function newPost(form: FormData) {
  const user = await assertStudioUser();
  const template = String(form.get("template") ?? "");
  const contentJson = templateContent(template);
  const id = createPost(user, contentJson ? { contentJson: cleanContent(contentJson) } : {});
  logAudit(user.id, "post.create", id, contentJson ? `template: ${template}` : undefined);
  redirect(`/studio/posts/${id}`);
}

export async function duplicatePostAction(id: string) {
  return run(async () => {
    const user = await assertStudioUser();
    const copy = duplicatePost(user, String(id));
    logAudit(user.id, "post.duplicate", copy, `from ${String(id)}`);
    return { id: copy };
  });
}

export async function setFeaturedAction(id: string, featured: boolean) {
  return run(async () => {
    const user = await assertStudioUser();
    setFeatured(user, String(id), featured === true);
    logAudit(user.id, featured === true ? "post.feature" : "post.unfeature", String(id));
    return {};
  });
}

export async function savePostAction(id: string, version: number, patch: PostPatch, keepCurrent = false) {
  return run(async () => {
    const user = await assertStudioUser();
    return savePost(user, String(id), Number(version), cleanPatch(patch), keepCurrent === true);
  });
}

export async function publishPostAction(id: string, version: number, publishAt: string | null) {
  return run(async () => {
    const user = await assertStudioUser();
    const when = publishAt ? new Date(publishAt) : null;
    if (when && Number.isNaN(when.getTime())) throw new PostError("The publish date is invalid.");
    const result = publishPost(user, String(id), Number(version), when);
    logAudit(user.id, "post.publish", String(id), result.publishedAt.toISOString());
    refreshPostPages();
    // Live now: tell search engines straight away. Scheduled posts are announced when their time comes.
    if (result.publishedAt <= new Date()) void announcePosts([{ id: String(id), slug: result.slug }]);
    if (result.firstPublish) after(() => notifyWriter(String(id), user, { kind: "published" }));
    return { version: result.version, publishedAt: result.publishedAt.toISOString() };
  });
}

const statusChanges: StatusChange[] = ["submit", "withdraw", "request_changes", "unpublish", "archive", "restore"];

export async function changeStatusAction(id: string, version: number, change: StatusChange, note = "", archivedToId: string | null = null) {
  return run(async () => {
    const user = await assertStudioUser();
    if (!statusChanges.includes(change)) throw new PostError("Unknown status change.");
    const result = changeStatus(user, String(id), Number(version), change, String(note ?? ""), archivedToId ? String(archivedToId) : null);
    // "post.restore" already means restoring an old version.
    logAudit(user.id, change === "restore" ? "post.unarchive" : `post.${change}`, String(id));
    if (change === "unpublish" || change === "archive") refreshPostPages();
    if (change === "submit") after(() => notifyReview(String(id), user, String(note ?? "")));
    if (change === "request_changes") after(() => notifyWriter(String(id), user, { kind: "changes", note: String(note ?? "") }));
    return result;
  });
}

/** Paste Markdown: returns editor content to insert at the cursor. Images are added to the library. */
export async function convertMarkdownAction(text: string, folderId: string | null) {
  try {
    const user = await assertStudioUser();
    const result = await convertPastedMarkdown(user, String(text ?? ""), folderId ? String(folderId) : null);
    return { ok: true as const, content: JSON.parse(JSON.stringify(result.content)) as JSONContent[], report: result.report };
  } catch (error) {
    if (error instanceof ImportError) return { ok: false as const, error: error.message };
    if (error instanceof StudioAccessError) return { ok: false as const, error: "You were signed out. Sign in again." };
    console.error("Paste Markdown failed", error);
    return { ok: false as const, error: "Something went wrong converting that Markdown." };
  }
}

export async function listRevisionsAction(id: string) {
  return run(async () => {
    const user = await assertStudioUser();
    const revisions = listRevisions(user, String(id)).map((row) => ({ ...row, createdAt: row.createdAt.toISOString() }));
    return { revisions };
  });
}

export async function getRevisionAction(id: string, revisionId: string) {
  return run(async () => {
    const user = await assertStudioUser();
    return { revision: JSON.parse(JSON.stringify(getRevision(user, String(id), String(revisionId)))) as ReturnType<typeof getRevision> };
  });
}

export async function getLiveVersionAction(id: string) {
  return run(async () => {
    const user = await assertStudioUser();
    return { version: JSON.parse(JSON.stringify(getLiveVersion(user, String(id)))) as ReturnType<typeof getLiveVersion> };
  });
}

export async function restoreRevisionAction(id: string, version: number, revisionId: string) {
  return run(async () => {
    const user = await assertStudioUser();
    const result = restoreRevision(user, String(id), Number(version), String(revisionId));
    logAudit(user.id, "post.restore", String(id), String(revisionId));
    return result;
  });
}

export async function deletePostAction(id: string) {
  const result = await run(async () => {
    const user = await assertStudioUser();
    const post = deletePost(user, String(id));
    logAudit(user.id, "post.delete", post.id, post.title);
    return {};
  });
  if (result.ok) redirect("/studio");
  return result;
}
