"use server";

import { addComment, deleteComment, listComments, moveComments, resolveComment, type Anchor } from "../../lib/studio/comments";
import { logAudit } from "../../lib/studio/audit";
import { assertStudioUser, type StudioUser } from "../../lib/studio/session";
import { run } from "./run-action";

/** Every change answers with the post's comments, so the panel also picks up what others wrote. */
function change(postId: string, work: (user: StudioUser) => void) {
  return run(async () => {
    const user = await assertStudioUser();
    work(user);
    return { comments: listComments(user, postId) };
  });
}

function cleanAnchor(value: Anchor | null): Anchor | null {
  if (!value || typeof value !== "object" || typeof value.quote !== "string" || !value.quote.trim()) return null;
  return { quote: value.quote, before: String(value.before ?? ""), after: String(value.after ?? "") };
}

export async function listCommentsAction(postId: string) {
  return change(String(postId), () => {});
}

export async function addCommentAction(postId: string, body: string, anchor: Anchor | null, parentId: string | null) {
  return change(String(postId), (user) => {
    addComment(user, String(postId), { body: String(body ?? ""), anchor: cleanAnchor(anchor), parentId: parentId ? String(parentId) : null });
  });
}

export async function resolveCommentAction(postId: string, id: string, resolved: boolean) {
  return change(String(postId), (user) => resolveComment(user, String(postId), String(id), resolved === true));
}

export async function deleteCommentAction(postId: string, id: string) {
  return change(String(postId), (user) => {
    deleteComment(user, String(postId), String(id));
    logAudit(user.id, "comment.delete", String(postId), String(id));
  });
}

export async function moveCommentsAction(postId: string, anchors: ({ id: string } & Anchor)[]) {
  return change(String(postId), (user) => {
    const clean = (Array.isArray(anchors) ? anchors : []).slice(0, 200).flatMap((item) => {
      const anchor = cleanAnchor(item);
      return anchor && typeof item.id === "string" ? [{ id: item.id, ...anchor }] : [];
    });
    moveComments(user, String(postId), clean);
  });
}
