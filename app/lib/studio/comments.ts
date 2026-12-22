import "server-only";
import { randomUUID } from "node:crypto";
import { and, eq, isNull, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/sqlite-core";
import { getPostForEditor, PostError } from "../blog/posts";
import { getDb } from "../db";
import { postComments, user } from "../db/schema";
import { can, type StudioUser } from "./session";

/*
 * Comments on a post in the studio. Everyone who can open the post can read, write, reply and
 * resolve: editors and admins on any post, writers on their own.
 */

export type Anchor = { quote: string; before: string; after: string };

export type CommentView = Anchor & {
  id: string;
  parentId: string | null;
  body: string;
  createdAt: string;
  author: string | null;
  resolvedAt: string | null;
  resolvedBy: string | null;
  canDelete: boolean;
};

const maxBody = 2000;
export const maxQuote = 1000;

function assertOpen(person: StudioUser, postId: string) {
  if (getPostForEditor(person, postId).status === "archived") throw new PostError("This post is archived, so its comments can’t be changed.", "forbidden");
}

function find(postId: string, id: string) {
  const row = getDb().select().from(postComments).where(and(eq(postComments.id, id), eq(postComments.postId, postId))).get();
  if (!row) throw new PostError("That comment was deleted.", "not-found");
  return row;
}

/** In the order they were written, replies included. Times are only exact to the second. */
export function listComments(person: StudioUser, postId: string): CommentView[] {
  getPostForEditor(person, postId);
  const resolver = alias(user, "resolver");
  const rows = getDb().select({ comment: postComments, author: user.name, resolver: resolver.name }).from(postComments)
    .leftJoin(user, eq(postComments.userId, user.id)).leftJoin(resolver, eq(postComments.resolvedBy, resolver.id))
    .where(eq(postComments.postId, postId)).orderBy(sql`${postComments}.rowid`).all();
  return rows.map(({ comment, author, resolver }) => ({
    id: comment.id, parentId: comment.parentId, body: comment.body, quote: comment.quote, before: comment.before, after: comment.after,
    createdAt: comment.createdAt.toISOString(), author, resolvedAt: comment.resolvedAt?.toISOString() ?? null, resolvedBy: resolver,
    canDelete: can.publish(person) || (comment.userId === person.id && !rows.some((row) => row.comment.parentId === comment.id && row.comment.userId !== person.id)),
  }));
}

const cleanAnchor = (anchor: Anchor | null): Anchor => ({ quote: anchor?.quote.slice(0, maxQuote) ?? "", before: anchor?.before.slice(-60) ?? "", after: anchor?.after.slice(0, 60) ?? "" });

/** A new comment, on some text or on the whole post, or a reply. Replying to a resolved comment opens it again. */
export function addComment(person: StudioUser, postId: string, input: { body: string; anchor: Anchor | null; parentId: string | null }) {
  assertOpen(person, postId);
  const body = input.body.trim();
  if (!body) throw new PostError("Write something first.");
  if (body.length > maxBody) throw new PostError(`Keep a comment under ${maxBody.toLocaleString("en")} characters.`);
  const db = getDb();
  const id = randomUUID();
  if (input.parentId) {
    if (find(postId, input.parentId).parentId) throw new PostError("Reply to the first comment instead.");
    db.update(postComments).set({ resolvedAt: null, resolvedBy: null }).where(eq(postComments.id, input.parentId)).run();
  }
  db.insert(postComments).values({ id, postId, userId: person.id, parentId: input.parentId, body, ...cleanAnchor(input.parentId ? null : input.anchor) }).run();
  return id;
}

export function resolveComment(person: StudioUser, postId: string, id: string, resolved: boolean) {
  assertOpen(person, postId);
  if (find(postId, id).parentId) throw new PostError("Resolve the first comment instead.");
  getDb().update(postComments).set({ resolvedAt: resolved ? new Date() : null, resolvedBy: resolved ? person.id : null }).where(eq(postComments.id, id)).run();
}

/** Deletes a comment and its replies. Writers can delete their own, unless someone else has replied. */
export function deleteComment(person: StudioUser, postId: string, id: string) {
  assertOpen(person, postId);
  find(postId, id);
  if (!listComments(person, postId).find((comment) => comment.id === id)?.canDelete) throw new PostError("You can only delete your own comments that nobody has replied to.", "forbidden");
  const db = getDb();
  db.transaction(() => {
    db.delete(postComments).where(eq(postComments.parentId, id)).run();
    db.delete(postComments).where(eq(postComments.id, id)).run();
  });
}

/** After the commented text was edited: what it says now, so the place is found again next time. */
export function moveComments(person: StudioUser, postId: string, anchors: ({ id: string } & Anchor)[]) {
  assertOpen(person, postId);
  const db = getDb();
  db.transaction(() => {
    for (const { id, ...anchor } of anchors) {
      if (!anchor.quote.trim()) continue;
      db.update(postComments).set(cleanAnchor(anchor)).where(and(eq(postComments.id, id), eq(postComments.postId, postId), isNull(postComments.parentId))).run();
    }
  });
}
