"use server";

import { getSchema, type JSONContent } from "@tiptap/core";
import { Node as PMNode } from "@tiptap/pm/model";
import { redirect } from "next/navigation";
import { siteUrl } from "../../content/seo";
import { blogExtensions } from "../../lib/blog/extensions";
import { pingIndexNow } from "../../lib/blog/indexnow";
import { createPost, deletePost, PostError, publishPost, savePost, setStatus, type PostPatch } from "../../lib/blog/posts";
import { logAudit } from "../../lib/studio/audit";
import { assertStudioUser, StudioAccessError } from "../../lib/studio/session";

export type ActionResult<T = object> = ({ ok: true } & T) | { ok: false; error: string; conflict?: boolean; signedOut?: boolean };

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
    tags: Array.isArray(raw.tags) ? raw.tags.filter((tag): tag is string => typeof tag === "string").slice(0, 8) : [],
  };
}

async function run<T extends object>(work: () => T | Promise<T>): Promise<ActionResult<T>> {
  try {
    return { ok: true, ...(await work()) };
  } catch (error) {
    if (error instanceof StudioAccessError) return { ok: false, error: "You were signed out. Sign in again in another tab, then save.", signedOut: true };
    if (error instanceof PostError) return { ok: false, error: error.message, conflict: error.code === "conflict" };
    console.error("Studio action failed", error);
    return { ok: false, error: "Something went wrong on the server. Your changes are still in this tab." };
  }
}

export async function newPost() {
  const user = await assertStudioUser();
  const id = createPost(user);
  logAudit(user.id, "post.create", id);
  redirect(`/studio/posts/${id}`);
}

export async function savePostAction(id: string, version: number, patch: PostPatch) {
  return run(async () => {
    const user = await assertStudioUser();
    return savePost(user, String(id), Number(version), cleanPatch(patch));
  });
}

export async function publishPostAction(id: string, version: number, publishAt: string | null) {
  return run(async () => {
    const user = await assertStudioUser();
    const when = publishAt ? new Date(publishAt) : null;
    if (when && Number.isNaN(when.getTime())) throw new PostError("The publish date is invalid.");
    const result = publishPost(user, String(id), Number(version), when);
    logAudit(user.id, "post.publish", String(id), result.publishedAt.toISOString());
    if (result.publishedAt <= new Date()) void pingIndexNow([`${siteUrl}/blog/${result.slug}`, `${siteUrl}/blog`]);
    return { version: result.version, publishedAt: result.publishedAt.toISOString() };
  });
}

export async function setStatusAction(id: string, version: number, status: "draft" | "review" | "archived") {
  return run(async () => {
    const user = await assertStudioUser();
    if (!["draft", "review", "archived"].includes(status)) throw new PostError("Unknown status.");
    const result = setStatus(user, String(id), Number(version), status);
    logAudit(user.id, `post.${status}`, String(id));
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
