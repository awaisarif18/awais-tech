import "server-only";
import { randomUUID } from "node:crypto";
import type { JSONContent } from "@tiptap/core";
import { and, desc, eq, inArray, lte, ne, sql } from "drizzle-orm";
import { getDb } from "../db";
import { media, posts, postRevisions, postTags, redirects, tags, user, type PostStatus } from "../db/schema";
import { can, type StudioUser } from "../studio/session";
import { analyseContent, emptyDoc, slugify } from "./content";
import { blockingProblems, runSeoChecks, slugPattern } from "./seo";

export type PostRow = typeof posts.$inferSelect;

export class PostError extends Error {
  constructor(message: string, readonly code: "not-found" | "forbidden" | "conflict" | "invalid" = "invalid") {
    super(message);
  }
}

export type EditablePost = PostRow & { tags: string[]; authorName: string | null };

function tagsFor(postId: string) {
  return getDb()
    .select({ name: tags.name })
    .from(postTags)
    .innerJoin(tags, eq(postTags.tagId, tags.id))
    .where(eq(postTags.postId, postId))
    .all()
    .map((row) => row.name);
}

function load(id: string) {
  const row = getDb()
    .select({ post: posts, authorName: user.name })
    .from(posts)
    .leftJoin(user, eq(posts.authorId, user.id))
    .where(eq(posts.id, id))
    .get();
  if (!row) throw new PostError("This post no longer exists.", "not-found");
  return { ...row.post, authorName: row.authorName, tags: tagsFor(id) } satisfies EditablePost;
}

function assertCanEdit(editor: StudioUser, post: PostRow) {
  if (can.editAnyPost(editor)) return;
  if (post.authorId !== editor.id) throw new PostError("You can only edit your own posts.", "forbidden");
  if (post.status === "published") throw new PostError("Published posts can only be changed by an editor.", "forbidden");
}

export function getPostForEditor(editor: StudioUser, id: string) {
  const post = load(id);
  if (!can.editAnyPost(editor) && post.authorId !== editor.id) throw new PostError("You can only open your own posts.", "forbidden");
  return withPending(post);
}

export function listStudioPosts(editor: StudioUser) {
  const db = getDb();
  const query = db
    .select({
      id: posts.id, title: posts.title, slug: posts.slug, status: posts.status,
      publishedAt: posts.publishedAt, updatedAt: posts.updatedAt, authorName: user.name, source: posts.source,
    })
    .from(posts)
    .leftJoin(user, eq(posts.authorId, user.id))
    .orderBy(desc(posts.updatedAt));
  return (can.editAnyPost(editor) ? query : query.where(eq(posts.authorId, editor.id))).all();
}

function uniqueSlug(base: string, exceptId?: string) {
  const db = getDb();
  const taken = (slug: string) =>
    Boolean(db.select({ id: posts.id }).from(posts).where(exceptId ? and(eq(posts.slug, slug), ne(posts.id, exceptId)) : eq(posts.slug, slug)).get()) ||
    Boolean(db.select({ id: redirects.postId }).from(redirects).where(exceptId ? and(eq(redirects.fromSlug, slug), ne(redirects.postId, exceptId)) : eq(redirects.fromSlug, slug)).get());
  if (!taken(base)) return base;
  for (let n = 2; n < 500; n += 1) if (!taken(`${base}-${n}`)) return `${base}-${n}`;
  return `${base}-${randomUUID().slice(0, 8)}`;
}

export function createPost(author: StudioUser, init: Partial<Pick<PostRow, "title" | "source" | "sourceRef">> & { contentJson?: JSONContent } = {}) {
  const id = randomUUID();
  const title = init.title?.trim() ?? "";
  getDb().insert(posts).values({
    id,
    slug: uniqueSlug(slugify(title) || `untitled-${id.slice(0, 6)}`),
    title,
    contentJson: init.contentJson ?? emptyDoc,
    authorId: author.id,
    source: init.source ?? "manual",
    sourceRef: init.sourceRef ?? null,
  }).run();
  return id;
}

export type PostPatch = {
  title: string;
  slug: string;
  excerpt: string;
  contentJson: JSONContent;
  seoTitle: string;
  seoDescription: string;
  focusKeyword: string;
  canonicalUrl: string;
  noindex: boolean;
  coverMediaId: string | null;
  tags: string[];
};

function setTags(postId: string, names: string[]) {
  const db = getDb();
  const clean = [...new Map(names.map((name) => [slugify(name, 40), name.trim().slice(0, 40)])).entries()].filter(([slug]) => slug);
  db.delete(postTags).where(eq(postTags.postId, postId)).run();
  for (const [slug, name] of clean.slice(0, 8)) {
    db.insert(tags).values({ id: randomUUID(), slug, name }).onConflictDoNothing().run();
    const tag = db.select({ id: tags.id }).from(tags).where(eq(tags.slug, slug)).get()!;
    db.insert(postTags).values({ postId, tagId: tag.id }).onConflictDoNothing().run();
  }
}

type CleanPatch = PostPatch & { slug: string };

function validatePatch(current: PostRow, patch: PostPatch): CleanPatch {
  const db = getDb();
  const slug = slugify(patch.slug) || current.slug;
  if (!slugPattern.test(slug)) throw new PostError("The URL slug is invalid.");
  if (slug !== current.slug && uniqueSlug(slug, current.id) !== slug) throw new PostError("Another post already uses that URL.");
  if (patch.coverMediaId && !db.select({ id: media.id }).from(media).where(eq(media.id, patch.coverMediaId)).get()) {
    throw new PostError("The cover image no longer exists.");
  }
  return {
    ...patch,
    slug,
    title: patch.title.trim().slice(0, 200),
    excerpt: patch.excerpt.trim().slice(0, 400),
    seoTitle: patch.seoTitle.trim().slice(0, 120),
    seoDescription: patch.seoDescription.trim().slice(0, 300),
    focusKeyword: patch.focusKeyword.trim().slice(0, 80),
    canonicalUrl: patch.canonicalUrl.trim().slice(0, 300),
  };
}

/** Writes a patch to the live columns, adding a redirect when a published URL changes. */
function applyPatch(current: PostRow, patch: CleanPatch, version: number) {
  const db = getDb();
  if (patch.slug !== current.slug && current.publishedAt) {
    db.insert(redirects).values({ fromSlug: current.slug, postId: current.id }).onConflictDoNothing().run();
  }
  db.delete(redirects).where(and(eq(redirects.fromSlug, patch.slug), eq(redirects.postId, current.id))).run();
  db.update(posts).set({
    title: patch.title,
    slug: patch.slug,
    excerpt: patch.excerpt,
    contentJson: patch.contentJson,
    contentText: analyseContent(patch.contentJson).text,
    seoTitle: patch.seoTitle,
    seoDescription: patch.seoDescription,
    focusKeyword: patch.focusKeyword,
    canonicalUrl: patch.canonicalUrl,
    noindex: patch.noindex,
    coverMediaId: patch.coverMediaId,
    pendingJson: null,
    updatedAt: new Date(),
    version,
  }).where(eq(posts.id, current.id)).run();
  setTags(current.id, patch.tags);
}

/** The post as the editor should see it: pending edits on top of the live version. */
function withPending(post: EditablePost): EditablePost & { hasPending: boolean } {
  const pending = post.pendingJson as CleanPatch | null;
  if (!pending) return { ...post, hasPending: false };
  return { ...post, ...pending, tags: pending.tags, hasPending: true };
}

/**
 * Saves a draft or an edit. Fails if someone else saved first.
 * Published posts keep the edit as pending until it is published again.
 */
export function savePost(editor: StudioUser, id: string, baseVersion: number, patch: PostPatch) {
  const db = getDb();
  return db.transaction(() => {
    const current = load(id);
    assertCanEdit(editor, current);
    if (current.version !== baseVersion) throw new PostError("Someone else saved this post. Reload to see their changes.", "conflict");
    const clean = validatePatch(current, patch);
    const version = current.version + 1;
    if (current.status === "published") {
      db.update(posts).set({ pendingJson: clean, version }).where(eq(posts.id, id)).run();
      return { version, slug: clean.slug, pending: true };
    }
    applyPatch(current, clean, version);
    return { version, slug: clean.slug, pending: false };
  });
}

function snapshot(post: PostRow, editorId: string, note: string) {
  getDb().insert(postRevisions).values({
    id: randomUUID(), postId: post.id, version: post.version, title: post.title, contentJson: post.contentJson, editorId, note,
  }).run();
}

export function publishPost(editor: StudioUser, id: string, baseVersion: number, publishAt: Date | null) {
  if (!can.publish(editor)) throw new PostError("Only editors and admins can publish.", "forbidden");
  const db = getDb();
  return db.transaction(() => {
    const current = load(id);
    if (current.version !== baseVersion) throw new PostError("Save your latest changes first.", "conflict");
    const post = withPending(current);
    const coverAlt = post.coverMediaId ? db.select({ alt: media.alt }).from(media).where(eq(media.id, post.coverMediaId)).get()?.alt ?? "" : "";
    const problems = blockingProblems(runSeoChecks({ ...post, coverAlt, contentJson: post.contentJson as JSONContent }));
    if (problems.length) throw new PostError(`Fix these before publishing: ${problems.map((problem) => problem.label).join("; ")}.`);
    const version = current.version + 1;
    if (post.hasPending) applyPatch(current, current.pendingJson as CleanPatch, version);
    const publishedAt = publishAt ?? (current.status === "published" && current.publishedAt ? current.publishedAt : new Date());
    db.update(posts).set({ status: "published", publishedAt, version, updatedAt: new Date() }).where(eq(posts.id, id)).run();
    snapshot(load(id), editor.id, publishedAt > new Date() ? "Scheduled" : "Published");
    return { version, slug: post.slug, publishedAt };
  });
}

export function setStatus(editor: StudioUser, id: string, baseVersion: number, status: Exclude<PostStatus, "published">) {
  const post = load(id);
  if (post.version !== baseVersion) throw new PostError("Save your latest changes first.", "conflict");
  if (status === "review") assertCanEdit(editor, post);
  else if (!can.publish(editor) && !(post.authorId === editor.id && post.status !== "published")) {
    throw new PostError("Only editors and admins can change this post’s status.", "forbidden");
  }
  const version = post.version + 1;
  const db = getDb();
  db.transaction(() => {
    if (post.pendingJson) applyPatch(post, post.pendingJson as CleanPatch, version);
    db.update(posts).set({ status, version, updatedAt: new Date() }).where(eq(posts.id, id)).run();
  });
  return { version };
}

export function deletePost(editor: StudioUser, id: string) {
  const post = load(id);
  const allowed = can.publish(editor) || (post.authorId === editor.id && post.status !== "published");
  if (!allowed) throw new PostError("You can’t delete this post.", "forbidden");
  if (post.status === "published") throw new PostError("Unpublish the post before deleting it.");
  getDb().delete(posts).where(eq(posts.id, id)).run();
  return post;
}

/* Public queries: only published posts whose time has come. */

const isLive = () => and(eq(posts.status, "published"), lte(posts.publishedAt, new Date()));

export type PublicPost = PostRow & { authorName: string | null; tags: { slug: string; name: string }[]; cover: typeof media.$inferSelect | null };

export function getPublishedPost(slug: string): PublicPost | null {
  const row = getDb()
    .select({ post: posts, authorName: user.name, cover: media })
    .from(posts)
    .leftJoin(user, eq(posts.authorId, user.id))
    .leftJoin(media, eq(posts.coverMediaId, media.id))
    .where(and(eq(posts.slug, slug), isLive()))
    .get();
  if (!row) return null;
  const postTagRows = getDb().select({ slug: tags.slug, name: tags.name }).from(postTags).innerJoin(tags, eq(postTags.tagId, tags.id)).where(eq(postTags.postId, row.post.id)).all();
  return { ...row.post, authorName: row.authorName, cover: row.cover, tags: postTagRows };
}

export function findRedirect(slug: string) {
  const row = getDb()
    .select({ slug: posts.slug })
    .from(redirects)
    .innerJoin(posts, eq(redirects.postId, posts.id))
    .where(and(eq(redirects.fromSlug, slug), isLive()))
    .get();
  return row?.slug ?? null;
}

export function listPublishedPosts(options: { tag?: string; limit?: number } = {}) {
  const db = getDb();
  let ids: string[] | null = null;
  if (options.tag) {
    ids = db.select({ id: postTags.postId }).from(postTags).innerJoin(tags, eq(postTags.tagId, tags.id)).where(eq(tags.slug, options.tag)).all().map((row) => row.id);
    if (!ids.length) return [];
  }
  return db
    .select({
      id: posts.id, slug: posts.slug, title: posts.title, excerpt: posts.excerpt, seoDescription: posts.seoDescription,
      publishedAt: posts.publishedAt, updatedAt: posts.updatedAt, contentText: posts.contentText, noindex: posts.noindex,
      authorName: user.name, cover: media,
    })
    .from(posts)
    .leftJoin(user, eq(posts.authorId, user.id))
    .leftJoin(media, eq(posts.coverMediaId, media.id))
    .where(ids ? and(isLive(), inArray(posts.id, ids)) : isLive())
    .orderBy(desc(posts.publishedAt))
    .limit(options.limit ?? 200)
    .all();
}

export function listTagsInUse() {
  return getDb()
    .select({ slug: tags.slug, name: tags.name, count: sql<number>`count(*)` })
    .from(tags)
    .innerJoin(postTags, eq(postTags.tagId, tags.id))
    .innerJoin(posts, eq(postTags.postId, posts.id))
    .where(isLive())
    .groupBy(tags.id)
    .orderBy(tags.name)
    .all();
}
