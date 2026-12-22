import { Extension, type Editor } from "@tiptap/core";
import type { Node as PMNode } from "@tiptap/pm/model";
import { NodeSelection, Plugin, TextSelection, type EditorState, type Transaction } from "@tiptap/pm/state";
import { galleryLimit } from "../../../lib/blog/extensions";

/** The top-level block at a position, or the one with the cursor. */
function blockAt(state: EditorState, pos?: number) {
  const { selection, doc } = state;
  const index = (pos === undefined ? selection.$from : doc.resolve(pos)).index(0);
  if (index >= doc.childCount) return null;
  let from = 0;
  for (let i = 0; i < index; i += 1) from += doc.child(i).nodeSize;
  return { index, from, node: doc.child(index) };
}

/** Swaps a top-level block with its neighbour. The cursor goes along. */
function move(state: EditorState, tr: Transaction, direction: -1 | 1, pos?: number) {
  const block = blockAt(state, pos);
  if (!block || block.index + direction < 0 || block.index + direction >= state.doc.childCount) return false;
  const { from, node } = block;
  const target = direction < 0 ? from - state.doc.child(block.index - 1).nodeSize : from + state.doc.child(block.index + 1).nodeSize;
  const { selection } = state;
  const inside = selection.from >= from && selection.to <= from + node.nodeSize;
  tr.delete(from, from + node.nodeSize).insert(target, node);
  if (inside && selection instanceof TextSelection) tr.setSelection(TextSelection.create(tr.doc, selection.anchor - from + target, selection.head - from + target));
  else if (NodeSelection.isSelectable(node)) tr.setSelection(NodeSelection.create(tr.doc, target));
  tr.scrollIntoView();
  return true;
}

/**
 * Starts dragging a top-level block from outside the text. The editor's own drop code then moves the
 * selected block and draws the line where it will land.
 */
export function startBlockDrag(editor: Editor, pos: number, data: DataTransfer) {
  const { view } = editor;
  const dom = view.nodeDOM(pos);
  if (!(dom instanceof HTMLElement)) return false;
  view.dispatch(view.state.tr.setSelection(NodeSelection.create(view.state.doc, pos)));
  const slice = view.state.selection.content();
  data.clearData();
  data.effectAllowed = "copyMove";
  data.setData("text/html", view.serializeForClipboard(slice).dom.innerHTML);
  data.setDragImage(dom, 0, 0);
  view.dragging = { slice, move: true };
  return true;
}

export function endBlockDrag(editor: Editor) {
  editor.view.dragging = null;
}

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    blockMoves: {
      moveBlock: (direction: -1 | 1, pos?: number) => ReturnType;
      duplicateBlock: (pos: number) => ReturnType;
      deleteBlock: (pos: number) => ReturnType;
    };
  }
}

export const BlockMoves = Extension.create({
  name: "blockMoves",
  addCommands() {
    return {
      moveBlock: (direction, pos) => ({ state, tr, dispatch }) => (dispatch ? move(state, tr, direction, pos) : true),
      duplicateBlock: (pos) => ({ state, tr }) => {
        const block = blockAt(state, pos);
        if (block) tr.insert(block.from + block.node.nodeSize, block.node);
        return Boolean(block);
      },
      deleteBlock: (pos) => ({ state, tr }) => {
        const block = blockAt(state, pos);
        if (!block) return false;
        const to = block.from + block.node.nodeSize;
        // A post always has at least one block.
        if (state.doc.childCount === 1) tr.replaceWith(block.from, to, state.schema.nodes.paragraph.create());
        else tr.delete(block.from, to);
        return true;
      },
    };
  },
  addKeyboardShortcuts() {
    return {
      "Alt-Shift-ArrowUp": () => this.editor.commands.moveBlock(-1),
      "Alt-Shift-ArrowDown": () => this.editor.commands.moveBlock(1),
    };
  },
});

/** A gallery needs two images. When one is left, it becomes an ordinary image, and an empty one goes. */
export const TidyGalleries = Extension.create({
  name: "tidyGalleries",
  addProseMirrorPlugins() {
    return [new Plugin({
      appendTransaction(transactions, _old, state) {
        if (!transactions.some((transaction) => transaction.docChanged)) return null;
        const loose: { from: number; to: number; images: PMNode[] }[] = [];
        state.doc.descendants((node, pos) => {
          if (node.isTextblock) return false;
          if (node.type.name !== "gallery") return true;
          const images = node.children.filter((image) => image.attrs.src || image.attrs.missing);
          if (images.length < 2 || images.length < node.childCount) loose.push({ from: pos, to: pos + node.nodeSize, images });
          return false;
        });
        if (!loose.length) return null;
        const { tr } = state;
        for (const { from, to, images } of loose.reverse()) {
          if (images.length > 1) tr.replaceWith(from, to, state.schema.nodes.gallery.create(null, images));
          else if (images.length) tr.replaceWith(from, to, images);
          else tr.deleteRange(from, to);
        }
        return tr;
      },
    })];
  },
});

/** Images as gallery content: groups of 2 or 3, as even as possible. One image stays an image. */
export function inGalleries<T>(images: T[]): T[][] {
  const groups = Math.ceil(images.length / galleryLimit);
  const out: T[][] = [];
  let used = 0;
  for (let i = 0; i < groups; i += 1) {
    const size = Math.ceil((images.length - used) / (groups - i));
    out.push(images.slice(used, used + size));
    used += size;
  }
  return out;
}
