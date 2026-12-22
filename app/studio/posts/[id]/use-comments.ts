import { useEditorState, type Editor } from "@tiptap/react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Anchor, CommentView } from "../../../lib/studio/comments";
import { reach, type ActionResult } from "../action-result";
import { addCommentAction, deleteCommentAction, listCommentsAction, moveCommentsAction, resolveCommentAction } from "../comment-actions";
import { anchorAt, changedAnchors, commentRanges, openCommentEvent, type Range } from "./comment-marks";

export type Thread = CommentView & { replies: CommentView[] };

/** The post's comments, and their marks in the editor. `saved` is true while nothing waits to be saved. */
export function useComments({ editor, postId, initial, saved, editable, onOpen }: {
  editor: Editor | null;
  postId: string;
  initial: CommentView[];
  saved: boolean;
  editable: boolean;
  onOpen: () => void;
}) {
  const [comments, setComments] = useState(initial);
  const [draft, setDraft] = useState<(Anchor & Range) | null>(null);
  const [active, setActive] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const opened = useRef(onOpen);
  useEffect(() => {
    opened.current = onOpen;
  }, [onOpen]);

  const threads = useMemo<Thread[]>(() => comments.filter((comment) => !comment.parentId).map((comment) => ({ ...comment, replies: comments.filter((reply) => reply.parentId === comment.id) })), [comments]);
  const open = useMemo(() => threads.filter((thread) => !thread.resolvedAt), [threads]);

  useEffect(() => {
    editor?.commands.markComments({ comments: open });
  }, [editor, open]);

  // The commented text was edited and saved: remember what it says now.
  useEffect(() => {
    if (!editor || !saved || !editable) return;
    const changed = changedAnchors(editor.state, open);
    if (!changed.length) return;
    void reach(() => moveCommentsAction(postId, changed)).then((result) => {
      if (result.ok) setComments(result.comments);
    });
  }, [editor, saved, editable, open, postId]);

  // Where each comment's text is now. Follows the editor, so the panel is right as soon as a mark is placed or lost.
  const ranges = useEditorState({ editor, selector: ({ editor: current }) => (current ? Object.fromEntries(commentRanges(current.state)) : {}) });

  const select = useCallback((id: string | null) => {
    setActive(id);
    editor?.commands.markComments({ active: id });
  }, [editor]);

  useEffect(() => {
    const onClick = (event: Event) => {
      select((event as CustomEvent<{ id: string }>).detail.id);
      opened.current();
    };
    window.addEventListener(openCommentEvent, onClick);
    return () => window.removeEventListener(openCommentEvent, onClick);
  }, [select]);

  /** Starts a comment on the selected text. */
  const start = useCallback(() => {
    if (!editor) return;
    const { from, to } = editor.state.selection;
    const anchor = anchorAt(editor.state.doc, { from, to });
    setDraft(anchor);
    setActive(null);
    editor.commands.markComments({ draft: anchor && { from: anchor.from, to: anchor.to }, active: null });
    opened.current();
  }, [editor]);

  const cancel = useCallback(() => {
    setDraft(null);
    editor?.commands.markComments({ draft: null });
  }, [editor]);

  async function change(work: () => Promise<ActionResult<{ comments: CommentView[] }>>) {
    setBusy(true);
    const result = await reach(work);
    setBusy(false);
    setError(result.ok ? "" : result.error);
    if (result.ok) setComments(result.comments);
    return result.ok;
  }

  const refresh = useCallback(async () => {
    const result = await reach(() => listCommentsAction(postId));
    if (result.ok) setComments(result.comments);
  }, [postId]);

  return {
    threads, open, draft, active, error, busy, start, cancel, select, refresh,
    /** Where a comment's text is now, or null when it's about the whole post or the text is gone. */
    rangeOf: (id: string) => ranges?.[id] ?? null,
    add: async (body: string) => {
      // The text may have been edited since the comment was started.
      const anchor = draft && { quote: draft.quote, before: draft.before, after: draft.after };
      const ok = await change(() => addCommentAction(postId, body, anchor, null));
      if (ok) cancel();
      return ok;
    },
    reply: (parentId: string, body: string) => change(() => addCommentAction(postId, body, null, parentId)),
    resolve: (id: string, resolved: boolean) => change(() => resolveCommentAction(postId, id, resolved)),
    remove: (id: string) => change(() => deleteCommentAction(postId, id)),
  };
}

export type Comments = ReturnType<typeof useComments>;
