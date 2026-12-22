import { Extension } from "@tiptap/core";
import type { Node as PMNode } from "@tiptap/pm/model";
import { Plugin, PluginKey, type EditorState } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";
import type { Anchor } from "../../../lib/studio/comments";

/*
 * Shows which text comments are about. The marks are drawn on top of the post and never saved in
 * it. While someone edits they move along with the text; when the post opens, the quoted words and
 * the words around them are looked up again.
 */

const contextLength = 40;
const maxQuote = 1000;
const longQuote = 25;

export type Range = { from: number; to: number };

/** All text of the post, with the place in the document of every character. */
function flatten(doc: PMNode) {
  let text = "";
  const at: number[] = [];
  doc.descendants((node, pos) => {
    if (!node.isTextblock) return;
    if (text) {
      text += "\n";
      at.push(pos);
    }
    node.forEach((child, offset) => {
      const part = child.isText ? child.text! : "\ufffc";
      for (let index = 0; index < part.length; index += 1) at.push(pos + 1 + offset + index);
      text += part;
    });
    return false;
  });
  return { text, at };
}

type Flat = ReturnType<typeof flatten>;

/** The text in a range without spaces at its ends, and the words around it. Null if there's no text. */
export function anchorAt(doc: PMNode, { from, to }: Range, flat: Flat = flatten(doc)): (Anchor & Range) | null {
  let start = flat.at.findIndex((pos) => pos >= from);
  if (start < 0) return null;
  let end = start;
  while (end < flat.at.length && flat.at[end] < to) end += 1;
  while (start < end && /[\s\ufffc]/.test(flat.text[start])) start += 1;
  while (end > start && /[\s\ufffc]/.test(flat.text[end - 1])) end -= 1;
  if (start === end) return null;
  end = Math.min(end, start + maxQuote);
  return {
    quote: flat.text.slice(start, end),
    before: flat.text.slice(Math.max(0, start - contextLength), start),
    after: flat.text.slice(end, end + contextLength),
    from: flat.at[start],
    to: flat.at[end - 1] + 1,
  };
}

function sameChars(a: string, b: string, fromEnd: boolean) {
  const length = Math.min(a.length, b.length);
  let count = 0;
  while (count < length && (fromEnd ? a.at(-1 - count) === b.at(-1 - count) : a[count] === b[count])) count += 1;
  return count;
}

/**
 * Finds the quoted text. If it's there more than once, the words around it decide. At least half of
 * those must match, unless the quote is long, so a comment never jumps to the same word elsewhere.
 */
export function locate(flat: Flat, anchor: Anchor): Range | null {
  if (!anchor.quote) return null;
  let best: { index: number; score: number } | null = null;
  let copies = 0;
  for (let index = flat.text.indexOf(anchor.quote); index >= 0; index = flat.text.indexOf(anchor.quote, index + 1)) {
    copies += 1;
    const score = sameChars(flat.text.slice(Math.max(0, index - contextLength), index), anchor.before, true)
      + sameChars(flat.text.slice(index + anchor.quote.length, index + anchor.quote.length + contextLength), anchor.after, false);
    if (!best || score > best.score) best = { index, score };
  }
  const familiar = best && best.score * 2 >= anchor.before.length + anchor.after.length;
  if (!best || !(familiar || (copies === 1 && anchor.quote.length >= longQuote))) return null;
  return { from: flat.at[best.index], to: flat.at[best.index + anchor.quote.length - 1] + 1 };
}

type Place = { id: string; anchor: Anchor; range: Range | null };
type MarksState = { places: Place[]; active: string | null; draft: Range | null; marks: DecorationSet };
type Change = { comments?: ({ id: string } & Anchor)[]; active?: string | null; draft?: Range | null };

const key = new PluginKey<MarksState>("comments");

/** Sent when a highlighted text is clicked. */
export const openCommentEvent = "studio:open-comment";

function draw(doc: PMNode, { places, active, draft }: Omit<MarksState, "marks">) {
  const marks = places.flatMap(({ id, range }) => (range ? [Decoration.inline(range.from, range.to, { class: `ed-comment${id === active ? " is-active" : ""}`, "data-comment": id })] : []));
  if (draft) marks.push(Decoration.inline(draft.from, draft.to, { class: "ed-comment is-active" }));
  return DecorationSet.create(doc, marks);
}

/** Where each comment's text is now. Null when that text is gone. */
export const commentRanges = (state: EditorState) => new Map((key.getState(state)?.places ?? []).map((place) => [place.id, place.range]));

/** What the commented texts say now, for the comments whose text or surroundings changed. */
export function changedAnchors(state: EditorState, comments: ({ id: string } & Anchor)[]) {
  const ranges = commentRanges(state);
  const flat = flatten(state.doc);
  return comments.flatMap(({ id, quote, before, after }) => {
    const range = ranges.get(id);
    const now = range && anchorAt(state.doc, range, flat);
    if (!now || (now.quote === quote && now.before === before && now.after === after)) return [];
    return [{ id, quote: now.quote, before: now.before, after: now.after }];
  });
}

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    comments: { markComments: (change: Change) => ReturnType };
  }
}

export const CommentMarks = Extension.create({
  name: "comments",
  addCommands() {
    return { markComments: (change) => ({ tr, dispatch }) => { dispatch?.(tr.setMeta(key, change).setMeta("addToHistory", false)); return true; } };
  },
  addProseMirrorPlugins() {
    return [new Plugin<MarksState>({
      key,
      state: {
        init: () => ({ places: [], active: null, draft: null, marks: DecorationSet.empty }),
        apply(tr, value) {
          const change = tr.getMeta(key) as Change | undefined;
          if (!change && !tr.docChanged) return value;
          const move = (range: Range | null) => {
            if (!range || !tr.docChanged) return range;
            const moved = { from: tr.mapping.map(range.from, 1), to: tr.mapping.map(range.to, -1) };
            return moved.from < moved.to ? moved : null;
          };
          let places = value.places.map((place) => ({ ...place, range: move(place.range) }));
          if (change?.comments) places = change.comments.map(({ id, quote, before, after }) => ({ id, anchor: { quote, before, after }, range: places.find((place) => place.id === id)?.range ?? null }));
          // Also brings a mark back after undoing a deletion, or when the whole text was replaced.
          if (places.some((place) => !place.range && place.anchor.quote)) {
            const flat = flatten(tr.doc);
            places = places.map((place) => (place.range ? place : { ...place, range: locate(flat, place.anchor) }));
          }
          const next = { places, active: change?.active === undefined ? value.active : change.active, draft: change?.draft === undefined ? move(value.draft) : change.draft };
          return { ...next, marks: draw(tr.doc, next) };
        },
      },
      props: {
        decorations: (state) => key.getState(state)?.marks,
        handleClick(_view, _pos, event) {
          const id = (event.target as HTMLElement).closest?.("[data-comment]")?.getAttribute("data-comment");
          if (id) window.dispatchEvent(new CustomEvent(openCommentEvent, { detail: { id } }));
          return false;
        },
      },
    })];
  },
});
