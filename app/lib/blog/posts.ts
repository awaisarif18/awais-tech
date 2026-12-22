import "server-only";
import { randomUUID } from "node:crypto";
import type { JSONContent } from "@tiptap/core";
import { and, asc, count, desc, eq, inArray, isNull, lt, lte, ne, notInArray, or, sql } from "drizzle-orm";
import { cleanPostPages } from "../../content/post-pages";
import { getDb } from "../db";
import { authors, media, postAuthors, postComments, posts, postReviews, postRevisions, postTags, redirects, tags, user, type reviewActions } from "../db/schema";
import { can, type StudioUser } from "../studio/session";
import { analyseContent, centreFocus, cleanFocus, emptyDoc, focusPosition, slugify } from "./content";
import { blockingProblems, runSeoChecks, slugPattern } from "./seo";
import { viewCounts } from "./views";

export type PostRow = typeof posts.$inferSelect;

export class PostError extends Error {
  constructor(message: string, readonly code: "not-found" | "forbidden" | "conflict" | "invalid" = "invalid") {
    super(message);
  }
}

export type EditablePost = PostRow & { tags: string[]; authorName: string | null; authorIds: string[] };

function tagsFor(postId: string) {
  return getDb()
    .select({ name: tags.name })
    .from(postTags)
    .innerJoin(tags, eq(postTags.tagId, tags.id))
    .where(eq(postTags.postId, postId))
    .all()
    .map((row) => row.name);
}

/** Credited authors in order. */
function authorIdsOf(postId: string) {
  return getDb().select({ id: postAuthors.authorId }).from(postAuthors).where(eq(postAuthors.postId, postId)).orderBy(asc(postAuthors.position)).all().map((row) => row.id);
}

const ownerAuthorId = () => getDb().select({ id: authors.id }).from(authors).where(eq(authors.isOwner, true)).get()?.id ?? null;

function setAuthors(postId: string, ids: string[]) {
  const db = getDb();
  db.delete(postAuthors).where(eq(postAuthors.postId, postId)).run();
  ids.forEach((authorId, position) => db.insert(postAuthors).values({ postId, authorId, position }).run());
}

/** Pending edits and revisions saved before multiple authors carry a single bylineId instead. */
function authorIdsFromPatch(patch: Partial<PostPatch> & { bylineId?: string | null }): string[] | undefined {
  if (Array.isArray(patch.authorIds)) return patch.authorIds;
  if (patch.bylineId !== undefined) {
    const owner = ownerAuthorId();
    return patch.bylineId ? [patch.bylineId] : owner ? [owner] : [];
  }
  return undefined;
}

function load(id: string) {
  const row = getDb()
    .select({ post: posts, authorName: user.name })
    .from(posts)
    .leftJoin(user, eq(posts.authorId, user.id))
    .where(eq(posts.id, id))
    .get();
  if (!row) throw new PostError("This post no longer exists.", "not-found");
  return { ...row.post, authorName: row.authorName, tags: tagsFor(id), authorIds: authorIdsOf(id) } satisfies EditablePost;
}

/** Whether readers could open this post at some point, even if they can't now. */
export const wasLive = (post: Pick<PostRow, "publishedAt">) => Boolean(post.publishedAt && post.publishedAt <= new Date());

function assertCanEdit(editor: StudioUser, post: PostRow) {
  if (post.status === "archived") throw new PostError("This post is archived. Restore it to draft to edit it.", "forbidden");
  if (can.editAnyPost(editor)) return;
  if (post.authorId !== editor.id) throw new PostError("You can only edit your own posts.", "forbidden");
  if (post.status === "published") throw new PostError("Published posts can only be changed by an editor.", "forbidden");
  if (post.status === "review") throw new PostError("This post is waiting for review. Withdraw it to keep editing.", "forbidden");
}

/** Writers can't change anything while a post is in review or live. */
export function isLockedFor(editor: StudioUser, post: Pick<PostRow, "status">) {
  return !can.editAnyPost(editor) && (post.status === "review" || post.status === "published");
}

export function getPostForEditor(editor: StudioUser, id: string) {
  const post = load(id);
  if (!can.editAnyPost(editor) && post.authorId !== editor.id) throw new PostError("You can only open your own posts.", "forbidden");
  return withPending(post);
}

/**
 * The posts list, with what the list shows at a glance: SEO problems, words, missing alt text
 * and credited authors. Uses pending edits on live posts, as the editor does.
 */
export function listStudioPosts(editor: StudioUser) {
  const db = getDb();
  const query = db
    .select({ post: posts, writerName: user.name, coverAlt: media.alt })
    .from(posts)
    .leftJoin(user, eq(posts.authorId, user.id))
    .leftJoin(media, eq(posts.coverMediaId, media.id))
    .orderBy(desc(posts.updatedAt));
  const rows = (can.editAnyPost(editor) ? query : query.where(eq(posts.authorId, editor.id))).all();
  const credits = authorIdsByPost(rows.map((row) => row.post.id));
  const views = viewCounts();
  const comments = openComments();
  return rows.map(({ post, writerName, coverAlt }) => {
    const view = { ...post, ...((post.pendingJson as Partial<PostRow> | null) ?? {}) };
    const content = view.contentJson as JSONContent;
    const stats = analyseContent(content);
    const checks = runSeoChecks({ ...view, coverAlt: coverAlt ?? "", contentJson: content }, stats);
    const pendingAuthors = authorIdsFromPatch((post.pendingJson as Partial<PostPatch> | null) ?? {});
    return {
      id: post.id, title: view.title, slug: view.slug, status: post.status, source: post.source,
      publishedAt: post.publishedAt, updatedAt: post.updatedAt, createdAt: post.createdAt, writerName,
      authorIds: pendingAuthors ?? credits.get(post.id) ?? [],
      words: stats.words,
      problems: checks.filter((check) => check.blocking).length,
      warnings: checks.filter((check) => check.status === "warn").length,
      missingAlt: stats.images.some((image) => image.src && !image.alt) || Boolean(view.coverMediaId && !coverAlt?.trim()),
      hasPending: Boolean(post.pendingJson), featured: post.featured, seriesName: view.seriesName, seriesPart: view.seriesPart,
      views: views.get(post.id) ?? null, openComments: comments.get(post.id) ?? 0,
    };
  });
}

/** Unresolved comments per post. */
function openComments() {
  const rows = getDb().select({ postId: postComments.postId, n: count() }).from(postComments)
    .where(and(isNull(postComments.parentId), isNull(postComments.resolvedAt))).groupBy(postComments.postId).all();
  return new Map(rows.map((row) => [row.postId, row.n]));
}

export const countOpenComments = (postId: string) => openComments().get(postId) ?? 0;

/** Published and scheduled posts with their dates, for the calendar. Writers see their own. */
export function listCalendar(editor: StudioUser) {
  const rows = getDb().select({ id: posts.id, title: posts.title, publishedAt: posts.publishedAt, pending: posts.pendingJson }).from(posts)
    .where(and(eq(posts.status, "published"), can.editAnyPost(editor) ? undefined : eq(posts.authorId, editor.id))).orderBy(asc(posts.publishedAt)).all();
  return rows.flatMap(({ pending, ...row }) => (row.publishedAt ? [{ id: row.id, title: (pending as Partial<PostRow> | null)?.title ?? row.title, publishedAt: row.publishedAt }] : []));
}

/**
 * Gives a scheduled post another date. The version stays the same, so the post can be open in an
 * editor meanwhile, and edits that are waiting stay waiting.
 */
export function reschedulePost(editor: StudioUser, id: string, publishAt: Date) {
  const post = load(id);
  if (!can.publish(editor)) throw new PostError("Only editors and admins can move a scheduled post.", "forbidden");
  if (post.status !== "published" || wasLive(post)) throw new PostError("This post isn’t scheduled any more. Reload the page.", "conflict");
  if (!(publishAt > new Date())) throw new PostError("Pick a time in the future.");
  getDb().update(posts).set({ publishedAt: publishAt }).where(eq(posts.id, id)).run();
}

/** Addresses under /blog that belong to a page of their own. */
const reservedSlugs = ["search"];

export function uniqueSlug(base: string, exceptId?: string) {
  const db = getDb();
  const taken = (slug: string) =>
    reservedSlugs.includes(slug) ||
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
  // New posts are credited to the site owner until someone changes the authors.
  const owner = ownerAuthorId();
  if (owner) setAuthors(id, [owner]);
  return id;
}

/**
 * A new draft with another post's text and settings, including edits still waiting on a live post.
 * Left out: the address, a canonical link, the series, "Continue reading" and the pages it's shown on.
 */
export function duplicatePost(editor: StudioUser, id: string) {
  const source = getPostForEditor(editor, id);
  return getDb().transaction(() => {
    const title = `Copy of ${source.title || "untitled post"}`.slice(0, 200);
    const copyId = createPost(editor, { title });
    const copy = load(copyId);
    writePatch(editor, copy, {
      title, slug: copy.slug, excerpt: source.excerpt, contentJson: source.contentJson as JSONContent,
      seoTitle: source.seoTitle, seoDescription: source.seoDescription, focusKeyword: source.focusKeyword,
      canonicalUrl: "", noindex: source.noindex, coverMediaId: source.coverMediaId, coverFocus: source.coverFocus,
      tags: source.tags, authorIds: source.authorIds.length ? source.authorIds : undefined,
    });
    return copyId;
  });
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
  /** See the schema. Left out, a new cover starts centred and an unchanged one keeps its point. */
  coverFocus?: string;
  tags: string[];
  /** Credited authors in order: the lead first, then "with" the rest. */
  authorIds?: string[];
  /** The post suggested under "Continue reading". Null picks one automatically. */
  nextPostId?: string | null;
  /** Service pages and case studies that list this post. */
  showOn?: string[];
  /** Left out, the post stays where it is. An empty name takes it out of its series. */
  seriesName?: string;
  /** Left out with a name set, the post goes last. */
  seriesPart?: number | null;
};

/** Uses the spelling other parts already have, so "rag basics" joins "RAG Basics". */
function cleanSeries(postId: string, patch: PostPatch): Pick<PostPatch, "seriesName" | "seriesPart"> {
  if (patch.seriesName === undefined) return {};
  const typed = patch.seriesName.trim().replace(/\s+/g, " ").slice(0, 80);
  const key = slugify(typed, 80);
  if (!key) return { seriesName: "", seriesPart: null };
  const others = getDb().select({ name: posts.seriesName, part: posts.seriesPart }).from(posts).where(and(ne(posts.seriesName, ""), ne(posts.id, postId))).all()
    .filter((row) => slugify(row.name, 80) === key);
  const part = patch.seriesPart ?? Math.max(0, ...others.map((row) => row.part ?? 0)) + 1;
  return { seriesName: others[0]?.name ?? typed, seriesPart: Math.min(99, Math.max(1, Math.trunc(part) || 1)) };
}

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
  let authorIds = authorIdsFromPatch(patch);
  if (authorIds) {
    authorIds = [...new Set(authorIds)];
    if (!authorIds.length) throw new PostError("Credit at least one author.");
    if (authorIds.length > 5) throw new PostError("A post can credit up to 5 authors.");
    const known = db.select({ id: authors.id }).from(authors).where(inArray(authors.id, authorIds)).all().length;
    if (known !== authorIds.length) throw new PostError("One of the credited authors no longer exists.");
  }
  if (patch.nextPostId && (patch.nextPostId === current.id || !db.select({ id: posts.id }).from(posts).where(eq(posts.id, patch.nextPostId)).get())) {
    throw new PostError("The “Continue reading” post no longer exists. Pick another.");
  }
  return {
    ...patch,
    coverFocus: cleanFocus(patch.coverFocus) ?? (patch.coverMediaId === current.coverMediaId ? current.coverFocus : centreFocus),
    authorIds,
    showOn: patch.showOn && cleanPostPages(patch.showOn),
    ...cleanSeries(current.id, patch),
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
    coverFocus: patch.coverFocus ?? current.coverFocus,
    nextPostId: patch.nextPostId === undefined ? current.nextPostId : patch.nextPostId,
    showOn: patch.showOn ?? current.showOn,
    seriesName: patch.seriesName ?? current.seriesName,
    seriesPart: patch.seriesName === undefined ? current.seriesPart : patch.seriesPart ?? null,
    pendingJson: null,
    updatedAt: new Date(),
    version,
  }).where(eq(posts.id, current.id)).run();
  setTags(current.id, patch.tags);
  const ids = authorIdsFromPatch(patch);
  if (ids?.length) setAuthors(current.id, ids);
}

/** The post as the editor should see it: pending edits on top of the live version. */
function withPending(post: EditablePost): EditablePost & { hasPending: boolean } {
  const pending = post.pendingJson as CleanPatch | null;
  if (!pending) return { ...post, hasPending: false };
  return { ...post, ...pending, tags: pending.tags, authorIds: authorIdsFromPatch(pending) ?? post.authorIds, hasPending: true };
}

/**
 * Saves a draft or an edit. Fails if someone else saved first.
 * Published posts keep the edit as pending until it is published again.
 * `keepCurrent` puts the version being replaced in History first.
 */
export function savePost(editor: StudioUser, id: string, baseVersion: number, patch: PostPatch, keepCurrent = false) {
  const db = getDb();
  return db.transaction(() => {
    const current = load(id);
    assertCanEdit(editor, current);
    if (current.version !== baseVersion) throw new PostError("Someone else saved this post. Reload to see their changes.", "conflict");
    if (keepCurrent) snapshot(id, editor.id, "Before unsaved changes were restored");
    const result = writePatch(editor, current, patch);
    checkpoint(id, editor.id);
    return result;
  });
}

/** Stores a patch: on a live post it waits as a pending edit, otherwise it goes straight in. */
function writePatch(editor: StudioUser, current: EditablePost, patch: PostPatch) {
  const db = getDb();
  // Writers may credit themselves or others on drafts they can edit; editors see it in review.
  const editorView = withPending(current);
  const clean = validatePatch(current, { ...patch, authorIds: patch.authorIds ?? editorView.authorIds });
  const version = current.version + 1;
  if (current.status === "published") {
    db.update(posts).set({ pendingJson: clean, version }).where(eq(posts.id, current.id)).run();
    return { version, slug: clean.slug, pending: true };
  }
  applyPatch(current, clean, version);
  return { version, slug: clean.slug, pending: false };
}

/* History */

export type RevisionData = CleanPatch;

/** The post as the editor sees it, in the shape a restore needs. */
function revisionData(post: EditablePost): RevisionData {
  const view = withPending(post);
  return {
    title: view.title, slug: view.slug, excerpt: view.excerpt, contentJson: view.contentJson as JSONContent,
    seoTitle: view.seoTitle, seoDescription: view.seoDescription, focusKeyword: view.focusKeyword, canonicalUrl: view.canonicalUrl,
    noindex: view.noindex, coverMediaId: view.coverMediaId, coverFocus: view.coverFocus, tags: view.tags, authorIds: view.authorIds, nextPostId: view.nextPostId, showOn: view.showOn,
    seriesName: view.seriesName, seriesPart: view.seriesPart,
  };
}

/** What readers see now, without edits that are still waiting. */
export function getLiveVersion(editor: StudioUser, postId: string): RevisionData {
  getPostForEditor(editor, postId);
  return revisionData({ ...load(postId), pendingJson: null });
}

function snapshot(postId: string, editorId: string, note: string, kind: "milestone" | "checkpoint" = "milestone") {
  const post = load(postId);
  getDb().insert(postRevisions).values({
    id: randomUUID(), postId, version: post.version, title: post.title, contentJson: post.contentJson, editorId, note, kind, data: revisionData(post),
  }).run();
}

const checkpointGap = 10 * 60 * 1000;
const checkpointKeep = 50;
const checkpointMaxAge = 30 * 24 * 60 * 60 * 1000;

/** Autosave keeps a checkpoint every 10 minutes per post, and whenever a different person starts editing. */
function checkpoint(postId: string, editorId: string) {
  const db = getDb();
  const last = db.select({ editorId: postRevisions.editorId, createdAt: postRevisions.createdAt }).from(postRevisions)
    .where(eq(postRevisions.postId, postId)).orderBy(desc(postRevisions.createdAt)).limit(1).get();
  if (last && last.editorId === editorId && Date.now() - last.createdAt.getTime() < checkpointGap) return;
  snapshot(postId, editorId, "Autosave", "checkpoint");
  const keep = db.select({ id: postRevisions.id }).from(postRevisions)
    .where(and(eq(postRevisions.postId, postId), eq(postRevisions.kind, "checkpoint")))
    .orderBy(desc(postRevisions.createdAt)).limit(checkpointKeep).all().map((row) => row.id);
  db.delete(postRevisions).where(and(
    eq(postRevisions.postId, postId),
    eq(postRevisions.kind, "checkpoint"),
    lt(postRevisions.createdAt, new Date(Date.now() - checkpointMaxAge)),
    notInArray(postRevisions.id, keep),
  )).run();
}

export function listRevisions(editor: StudioUser, postId: string) {
  getPostForEditor(editor, postId);
  return getDb()
    .select({ id: postRevisions.id, createdAt: postRevisions.createdAt, note: postRevisions.note, kind: postRevisions.kind, editorName: user.name })
    .from(postRevisions)
    .leftJoin(user, eq(postRevisions.editorId, user.id))
    .where(eq(postRevisions.postId, postId))
    .orderBy(desc(postRevisions.createdAt))
    .limit(200)
    .all();
}

export function getRevision(editor: StudioUser, postId: string, revisionId: string): RevisionData {
  const current = getPostForEditor(editor, postId);
  const row = getDb().select().from(postRevisions).where(and(eq(postRevisions.id, revisionId), eq(postRevisions.postId, postId))).get();
  if (!row) throw new PostError("That version no longer exists.", "not-found");
  // Revisions saved before phase 2 only kept the title and body.
  return (row.data as RevisionData | null) ?? { ...revisionData(current), title: row.title, contentJson: row.contentJson as JSONContent };
}

/** Loads an old version as a new save. Later history stays. On a live post it becomes a pending edit. */
export function restoreRevision(editor: StudioUser, postId: string, baseVersion: number, revisionId: string) {
  const db = getDb();
  return db.transaction(() => {
    const data = getRevision(editor, postId, revisionId);
    const current = load(postId);
    assertCanEdit(editor, current);
    if (current.version !== baseVersion) throw new PostError("Save your latest changes first.", "conflict");
    // If another post took the old URL since, keep the current one.
    const slug = uniqueSlug(data.slug, postId) === data.slug ? data.slug : current.slug;
    const coverMediaId = data.coverMediaId && db.select({ id: media.id }).from(media).where(eq(media.id, data.coverMediaId)).get() ? data.coverMediaId : null;
    const result = writePatch(editor, current, { ...data, slug, coverMediaId });
    snapshot(postId, editor.id, "Restored an earlier version");
    return result;
  });
}

/* Review */

type ReviewAction = (typeof reviewActions)[number];

function addReview(postId: string, userId: string, action: ReviewAction, note = "") {
  getDb().insert(postReviews).values({ id: randomUUID(), postId, userId, action, note: note.trim().slice(0, 1000) }).run();
}

export function listReviews(postId: string) {
  return getDb()
    .select({ id: postReviews.id, action: postReviews.action, note: postReviews.note, createdAt: postReviews.createdAt, userName: user.name })
    .from(postReviews)
    .leftJoin(user, eq(postReviews.userId, user.id))
    .where(eq(postReviews.postId, postId))
    .orderBy(asc(postReviews.createdAt))
    .all();
}

export function countInReview() {
  return getDb().select({ n: count() }).from(posts).where(eq(posts.status, "review")).get()?.n ?? 0;
}

function assertPublishable(post: EditablePost) {
  const view = withPending(post);
  const coverAlt = view.coverMediaId ? getDb().select({ alt: media.alt }).from(media).where(eq(media.id, view.coverMediaId)).get()?.alt ?? "" : "";
  const problems = blockingProblems(runSeoChecks({ ...view, coverAlt, contentJson: view.contentJson as JSONContent }));
  return problems.map((problem) => problem.label);
}

export function publishPost(editor: StudioUser, id: string, baseVersion: number, publishAt: Date | null) {
  if (!can.publish(editor)) throw new PostError("Only editors and admins can publish.", "forbidden");
  const db = getDb();
  return db.transaction(() => {
    const current = load(id);
    if (current.version !== baseVersion) throw new PostError("Save your latest changes first.", "conflict");
    if (current.status === "archived") throw new PostError("Restore this post to draft before publishing it.");
    const post = withPending(current);
    const problems = assertPublishable(current);
    if (problems.length) throw new PostError(`Fix these before publishing: ${problems.join("; ")}.`);
    const version = current.version + 1;
    if (post.hasPending) applyPatch(current, current.pendingJson as CleanPatch, version);
    const publishedAt = publishAt ?? (current.status === "published" && current.publishedAt ? current.publishedAt : new Date());
    db.update(posts).set({ status: "published", publishedAt, version, updatedAt: new Date() }).where(eq(posts.id, id)).run();
    const wasPublished = current.status === "published";
    snapshot(id, editor.id, publishedAt > new Date() ? "Scheduled" : wasPublished ? "Updated live post" : "Published");
    if (!wasPublished) addReview(id, editor.id, "published");
    return { version, slug: post.slug, publishedAt, firstPublish: !wasPublished };
  });
}

export type StatusChange = "submit" | "withdraw" | "request_changes" | "unpublish" | "archive" | "restore";

/**
 * Moves a post through review. Writers submit and withdraw their own posts.
 * Editors request changes (with a note), unpublish and archive. Writers can archive drafts of
 * their own that were never live. Archiving an archived post again only changes where its visitors go.
 */
export function changeStatus(editor: StudioUser, id: string, baseVersion: number, change: StatusChange, note = "", archivedToId: string | null = null) {
  const db = getDb();
  return db.transaction(() => {
    const post = load(id);
    if (post.version !== baseVersion) throw new PostError("Save your latest changes first.", "conflict");
    const own = post.authorId === editor.id;
    const editorRole = can.publish(editor);
    const ownNeverLive = own && !wasLive(post);
    const rules: Record<StatusChange, { from: PostRow["status"][]; allowed: boolean; to: "draft" | "review" | "archived"; review?: ReviewAction; label: string }> = {
      submit: { from: ["draft"], allowed: own || editorRole, to: "review", review: "submitted", label: "Submitted for review" },
      withdraw: { from: ["review"], allowed: own || editorRole, to: "draft", review: "withdrawn", label: "Withdrawn from review" },
      request_changes: { from: ["review"], allowed: editorRole, to: "draft", review: "changes_requested", label: "Changes requested" },
      unpublish: { from: ["published"], allowed: editorRole, to: "draft", label: "Unpublished" },
      archive: {
        from: editorRole ? ["draft", "published", "archived"] : ["draft"], allowed: editorRole || ownNeverLive, to: "archived",
        label: post.status === "archived" ? "Changed where visitors go" : "Archived",
      },
      restore: { from: ["archived"], allowed: editorRole || ownNeverLive, to: "draft", label: "Restored to draft" },
    };
    const rule = rules[change];
    if (!rule) throw new PostError("Unknown status change.");
    if (!rule.allowed) throw new PostError("You can’t change this post’s status.", "forbidden");
    if (!rule.from.includes(post.status)) throw new PostError("The post’s status changed. Reload the page.", "conflict");
    if (change === "request_changes" && !note.trim() && !countOpenComments(id)) throw new PostError("Write a note or leave a comment saying what needs to change.");
    if (change === "submit") {
      const problems = assertPublishable(post);
      if (problems.length) throw new PostError(`Fix these before submitting: ${problems.join("; ")}.`);
    }
    if (change === "archive" && archivedToId) {
      if (!wasLive(post)) throw new PostError("This post was never live, so it has no visitors to send on.");
      const target = db.select({ id: posts.id }).from(posts).where(and(eq(posts.id, archivedToId), isLive())).get();
      if (!target || target.id === id) throw new PostError("Pick a different live post to send visitors to.");
    }
    const version = post.version + 1;
    if (post.pendingJson) applyPatch(post, post.pendingJson as CleanPatch, version);
    // Taking down a scheduled post cancels its date, so it never counts as having been live.
    const cancelled = post.status === "published" && !wasLive(post);
    db.update(posts).set({
      status: rule.to, version, updatedAt: new Date(),
      archivedToId: change === "archive" ? archivedToId : null,
      ...(cancelled ? { publishedAt: null } : {}),
    }).where(eq(posts.id, id)).run();
    if (rule.review) addReview(id, editor.id, rule.review, note);
    snapshot(id, editor.id, rule.label);
    return { version, status: rule.to };
  });
}

/** Puts a post at the top of the blog in place of the current one, or takes it off. Applies straight away. */
export function setFeatured(editor: StudioUser, id: string, featured: boolean) {
  const post = load(id);
  if (!can.publish(editor)) throw new PostError("Only editors and admins can choose the featured post.", "forbidden");
  if (featured && post.status !== "published") throw new PostError("Publish the post before featuring it.");
  const db = getDb();
  db.transaction(() => {
    db.update(posts).set({ featured: false }).where(featured ? eq(posts.featured, true) : eq(posts.id, id)).run();
    if (featured) db.update(posts).set({ featured: true }).where(eq(posts.id, id)).run();
  });
}

export function deletePost(editor: StudioUser, id: string) {
  const post = load(id);
  const allowed = can.publish(editor) || (post.authorId === editor.id && post.status !== "published" && !wasLive(post));
  if (!allowed) throw new PostError(wasLive(post) ? "This post has been live, so only an editor can delete it." : "You can’t delete this post.", "forbidden");
  if (post.status === "published") throw new PostError("Unpublish the post before deleting it.");
  getDb().delete(posts).where(eq(posts.id, id)).run();
  return post;
}

/* Public queries: only published posts whose time has come. */

/** Posts crediting an author. Posts with no credits at all belong to the owner. */
function authorFilter(author: { id: string; isOwner: boolean }) {
  const credited = sql`exists (select 1 from ${postAuthors} where ${postAuthors.postId} = ${posts.id} and ${postAuthors.authorId} = ${author.id})`;
  if (!author.isOwner) return credited;
  return or(credited, sql`not exists (select 1 from ${postAuthors} where ${postAuthors.postId} = ${posts.id})`);
}

/** Author ids per post, in order. */
function authorIdsByPost(postIds: string[]) {
  const map = new Map<string, string[]>();
  if (!postIds.length) return map;
  const rows = getDb().select().from(postAuthors).where(inArray(postAuthors.postId, postIds)).orderBy(asc(postAuthors.position)).all();
  for (const row of rows) map.set(row.postId, [...(map.get(row.postId) ?? []), row.authorId]);
  return map;
}

const isLive = () => and(eq(posts.status, "published"), lte(posts.publishedAt, new Date()));

export type PublicPost = PostRow & { tags: { slug: string; name: string }[]; cover: typeof media.$inferSelect | null; authorIds: string[] };

export function getPublishedPost(slug: string): PublicPost | null {
  const row = getDb()
    .select({ post: posts, cover: media })
    .from(posts)
    .leftJoin(media, eq(posts.coverMediaId, media.id))
    .where(and(eq(posts.slug, slug), isLive()))
    .get();
  if (!row) return null;
  const postTagRows = getDb().select({ slug: tags.slug, name: tags.name }).from(postTags).innerJoin(tags, eq(postTags.tagId, tags.id)).where(eq(postTags.postId, row.post.id)).all();
  return { ...row.post, cover: row.cover, tags: postTagRows, authorIds: authorIdsOf(row.post.id) };
}

/**
 * Where to send someone who opened an address with no live post. A renamed post redirects for good.
 * An archived post redirects temporarily, because browsers remember permanent redirects and the
 * post may come back.
 */
export function findRedirect(slug: string): { slug: string; permanent: boolean } | null {
  const db = getDb();
  const find = (where: ReturnType<typeof eq>) => db.select().from(posts).where(where).get();
  const renamed = db.select({ postId: redirects.postId }).from(redirects).where(eq(redirects.fromSlug, slug)).get();
  let post = find(eq(posts.slug, slug)) ?? (renamed && find(eq(posts.id, renamed.postId)));
  const seen = new Set<string>();
  while (post && !seen.has(post.id)) {
    if (post.status === "published" && wasLive(post)) return { slug: post.slug, permanent: seen.size === 0 };
    seen.add(post.id);
    post = post.status === "archived" && post.archivedToId ? find(eq(posts.id, post.archivedToId)) : undefined;
  }
  return null;
}

export type SeriesView = { name: string; position: number; parts: { id: string; slug: string; title: string }[] };

/**
 * The live parts of a post's series, in order. Null until there are two, counting the post itself,
 * which is always included so a preview shows where a draft would go.
 */
export function getSeries(post: { id: string; slug: string; title: string; seriesName: string; seriesPart: number | null; publishedAt: Date | null }): SeriesView | null {
  if (!post.seriesName) return null;
  const others = getDb()
    .select({ id: posts.id, slug: posts.slug, title: posts.title, seriesPart: posts.seriesPart, publishedAt: posts.publishedAt })
    .from(posts).where(and(isLive(), eq(posts.seriesName, post.seriesName), ne(posts.id, post.id))).all();
  if (!others.length) return null;
  const parts = [...others, post]
    .sort((a, b) => (a.seriesPart ?? 100) - (b.seriesPart ?? 100) || (a.publishedAt?.getTime() ?? Infinity) - (b.publishedAt?.getTime() ?? Infinity) || a.id.localeCompare(b.id));
  return { name: post.seriesName, position: parts.indexOf(post) + 1, parts: parts.map(({ id, slug, title }) => ({ id, slug, title })) };
}

/** Every series with its parts, for the editor. Writers don't see other people's unpublished posts. */
export function listSeries(editor: StudioUser, exceptId: string) {
  const rows = getDb()
    .select({ id: posts.id, title: posts.title, status: posts.status, authorId: posts.authorId, publishedAt: posts.publishedAt, seriesName: posts.seriesName, seriesPart: posts.seriesPart, pending: posts.pendingJson })
    .from(posts).where(and(ne(posts.id, exceptId), ne(posts.status, "archived"))).all();
  const series = new Map<string, { id: string; title: string; part: number | null; label: string }[]>();
  for (const { pending, ...row } of rows) {
    const live = row.status === "published" && wasLive(row);
    if (!live && !can.editAnyPost(editor) && row.authorId !== editor.id) continue;
    const view = { ...row, ...((pending as Partial<PostRow> | null) ?? {}) };
    if (!view.seriesName) continue;
    const label = live ? "live" : row.status === "published" ? "scheduled" : row.status === "review" ? "in review" : "draft";
    series.set(view.seriesName, [...(series.get(view.seriesName) ?? []), { id: row.id, title: view.title || "Untitled", part: view.seriesPart, label }]);
  }
  return [...series].map(([name, parts]) => ({ name, parts: parts.sort((a, b) => (a.part ?? 100) - (b.part ?? 100)) })).sort((a, b) => a.name.localeCompare(b.name));
}

type ReadingFrom = { id: string; nextPostId: string | null; tagSlugs: string[]; series: SeriesView | null };

/**
 * The post suggested at the end of another: the one chosen in the editor if it's live, otherwise the
 * next part of the series, the newest live post sharing a tag, or the newest live post.
 */
export function getContinueReading(post: ReadingFrom) {
  const db = getDb();
  const pick = (where: ReturnType<typeof and>) => db
    .select({ id: posts.id, slug: posts.slug, title: posts.title, excerpt: posts.excerpt, seoDescription: posts.seoDescription, contentText: posts.contentText, coverFocus: posts.coverFocus, cover: media })
    .from(posts)
    .leftJoin(media, eq(posts.coverMediaId, media.id))
    .where(and(isLive(), ne(posts.id, post.id), where))
    .orderBy(desc(posts.publishedAt))
    .limit(1)
    .get();
  if (post.nextPostId) {
    const chosen = pick(eq(posts.id, post.nextPostId));
    if (chosen) return chosen;
  }
  const nextPart = post.series?.parts[post.series.position];
  if (nextPart) {
    const found = pick(eq(posts.id, nextPart.id));
    if (found) return found;
  }
  if (post.tagSlugs.length) {
    const tagged = db.select({ id: postTags.postId }).from(postTags).innerJoin(tags, eq(postTags.tagId, tags.id)).where(inArray(tags.slug, post.tagSlugs)).all().map((row) => row.id);
    const shared = tagged.length ? pick(inArray(posts.id, tagged)) : undefined;
    if (shared) return shared;
  }
  return pick(undefined) ?? null;
}

/** The card data for "Continue reading", ready for the article. */
export function continueReadingCard(post: ReadingFrom, coverUrl: (fileName: string) => string) {
  const next = getContinueReading(post);
  if (!next) return null;
  return {
    id: next.id,
    inSeries: next.id === post.series?.parts[post.series.position]?.id,
    href: `/blog/${next.slug}`,
    title: next.title,
    excerpt: next.excerpt || next.seoDescription,
    minutes: Math.max(1, Math.round(next.contentText.split(/\s+/).filter(Boolean).length / 225)),
    cover: next.cover ? { url: coverUrl(next.cover.fileName), alt: next.cover.alt, width: next.cover.width, height: next.cover.height, position: focusPosition(next.coverFocus, next.cover) } : null,
  };
}

/**
 * Up to 3 other live posts sharing the most tags, newest first among equals.
 * Skips the post itself and anything already suggested under "Continue reading".
 */
export function getRelatedPosts(post: { id: string; tagSlugs: string[] }, exclude: string[] = [], limit = 3) {
  if (!post.tagSlugs.length) return [];
  const db = getDb();
  const shared = sql<number>`count(*)`;
  const ranked = db.select({ id: postTags.postId, shared })
    .from(postTags).innerJoin(tags, eq(postTags.tagId, tags.id)).innerJoin(posts, eq(postTags.postId, posts.id))
    .where(and(inArray(tags.slug, post.tagSlugs), isLive(), notInArray(posts.id, [post.id, ...exclude])))
    .groupBy(postTags.postId)
    .orderBy(desc(shared), desc(posts.publishedAt))
    .limit(limit)
    .all();
  if (!ranked.length) return [];
  const rows = db.select({ id: posts.id, slug: posts.slug, title: posts.title, excerpt: posts.excerpt, seoDescription: posts.seoDescription, publishedAt: posts.publishedAt, cover: media })
    .from(posts).leftJoin(media, eq(posts.coverMediaId, media.id)).where(inArray(posts.id, ranked.map((row) => row.id))).all();
  return ranked.map((row) => rows.find((item) => item.id === row.id)!).filter(Boolean);
}

/** The newest live posts a visitor should be pointed to, for the homepage or for one service page or case study. */
export function listPostsFor(options: { page?: string; limit: number }) {
  const onPage = options.page ? sql`exists (select 1 from json_each(${posts.showOn}) where value = ${options.page})` : undefined;
  return getDb()
    .select({
      slug: posts.slug, title: posts.title, excerpt: posts.excerpt, seoDescription: posts.seoDescription,
      publishedAt: posts.publishedAt, updatedAt: posts.updatedAt, contentText: posts.contentText,
      coverFocus: posts.coverFocus, cover: media,
    })
    .from(posts)
    .leftJoin(media, eq(posts.coverMediaId, media.id))
    .where(and(isLive(), eq(posts.noindex, false), onPage))
    .orderBy(desc(posts.publishedAt))
    .limit(options.limit)
    .all();
}

/** Tag names per live post, for search. */
export function tagNamesByPost() {
  const map = new Map<string, string[]>();
  for (const row of getDb().select({ postId: postTags.postId, name: tags.name }).from(postTags).innerJoin(tags, eq(postTags.tagId, tags.id)).all()) {
    map.set(row.postId, [...(map.get(row.postId) ?? []), row.name]);
  }
  return map;
}

/** Live posts, newest first, optionally by tag or by credited author. */
export function listPublishedPosts(options: { tag?: string; limit?: number; author?: { id: string; isOwner: boolean } } = {}) {
  const db = getDb();
  let ids: string[] | null = null;
  if (options.tag) {
    ids = db.select({ id: postTags.postId }).from(postTags).innerJoin(tags, eq(postTags.tagId, tags.id)).where(eq(tags.slug, options.tag)).all().map((row) => row.id);
    if (!ids.length) return [];
  }
  const rows = db
    .select({
      id: posts.id, slug: posts.slug, title: posts.title, excerpt: posts.excerpt, seoDescription: posts.seoDescription,
      publishedAt: posts.publishedAt, updatedAt: posts.updatedAt, contentText: posts.contentText, noindex: posts.noindex, featured: posts.featured, focusKeyword: posts.focusKeyword,
      coverFocus: posts.coverFocus, cover: media,
    })
    .from(posts)
    .leftJoin(media, eq(posts.coverMediaId, media.id))
    .where(and(
      isLive(),
      ids ? inArray(posts.id, ids) : undefined,
      options.author ? authorFilter(options.author) : undefined,
    ))
    .orderBy(desc(posts.publishedAt))
    .limit(options.limit ?? 200)
    .all();
  const credits = authorIdsByPost(rows.map((row) => row.id));
  return rows.map((row) => ({ ...row, authorIds: credits.get(row.id) ?? [] }));
}

/** Tags on live posts. `indexable` counts the posts search engines may list, and `updatedAt` is the newest change to those. */
export function listTagsInUse() {
  return getDb()
    .select({
      slug: tags.slug, name: tags.name, count: sql<number>`count(*)`,
      indexable: sql<number>`sum(${posts.noindex} = 0)`,
      updatedAt: sql<Date>`max(case when ${posts.noindex} = 0 then ${posts.updatedAt} end)`.mapWith((value) => new Date(value)),
    })
    .from(tags)
    .innerJoin(postTags, eq(postTags.tagId, tags.id))
    .innerJoin(posts, eq(postTags.postId, posts.id))
    .where(isLive())
    .groupBy(tags.id)
    .orderBy(tags.name)
    .all();
}
