import { Extension } from "@tiptap/core";
import type { Node as PMNode } from "@tiptap/pm/model";
import { Plugin, PluginKey } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";

export const longSentence = 30;
export const longParagraph = 120;

export type LongPart = { kind: "sentence" | "paragraph"; from: number; to: number; words: number; text: string };

const countWords = (text: string) => text.split(/\s+/).filter(Boolean).length;

/** Sentences and paragraphs that are hard to read in one go, with their place in the document. */
export function findLongParts(doc: PMNode): LongPart[] {
  const parts: LongPart[] = [];
  doc.descendants((node, pos) => {
    if (node.type.name !== "paragraph") return;
    // One character per position, so an index in the text is also a place in the document.
    const text = node.textBetween(0, node.content.size, undefined, "\n");
    const words = countWords(text);
    if (words > longParagraph) parts.push({ kind: "paragraph", from: pos, to: pos + node.nodeSize, words, text: text.trim() });
    // A sentence ends at . ! or ? before a space, so "3.5" and "awaisarif.tech" don't split it.
    for (const match of text.matchAll(/\S(?:[^.!?\n]|[.!?](?!["'”’)\]]*(?:\s|$)))*[.!?]*["'”’)\]]*/g)) {
      const length = countWords(match[0]);
      if (length > longSentence) parts.push({ kind: "sentence", from: pos + 1 + match.index, to: pos + 1 + match.index + match[0].length, words: length, text: match[0] });
    }
    return false;
  });
  return parts;
}

const key = new PluginKey<{ on: boolean; marks: DecorationSet }>("readability");

function decorate(doc: PMNode) {
  return DecorationSet.create(doc, findLongParts(doc).map((part) => (part.kind === "paragraph"
    ? Decoration.node(part.from, part.to, { class: "ed-long-paragraph" })
    : Decoration.inline(part.from, part.to, { class: "ed-long-sentence", title: `${part.words} words` }))));
}

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    readability: { showLongParts: (on: boolean) => ReturnType };
  }
}

/** Highlights long parts in the editor. They're drawn on top, never saved in the post. */
export const Readability = Extension.create({
  name: "readability",
  addCommands() {
    return { showLongParts: (on) => ({ tr, dispatch }) => { dispatch?.(tr.setMeta(key, on).setMeta("addToHistory", false)); return true; } };
  },
  addProseMirrorPlugins() {
    return [new Plugin({
      key,
      state: {
        init: () => ({ on: false, marks: DecorationSet.empty }),
        apply(tr, value) {
          const on = (tr.getMeta(key) as boolean | undefined) ?? value.on;
          if (on === value.on && !tr.docChanged) return value;
          return { on, marks: on ? decorate(tr.doc) : DecorationSet.empty };
        },
      },
      props: { decorations: (state) => key.getState(state)?.marks },
    })];
  },
});
