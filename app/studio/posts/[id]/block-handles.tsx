"use client";

import type { Editor } from "@tiptap/react";
import { ArrowDown, ArrowUp, Copy, GripVertical, Plus, Trash2 } from "lucide-react";
import { useEffect, useRef, useState, type DragEvent, type ReactNode } from "react";
import { endBlockDrag, startBlockDrag } from "./block-moves";
import { openBlockMenu } from "./slash-menu";

type Handle = { pos: number; top: number };
const buttonHeight = 26;

/** The block beside the mouse. Blocks are in order, so halving the list finds it quickly. */
function findBlock(editor: Editor, y: number, wrapper: HTMLElement): Handle | null {
  const { doc } = editor.state;
  const starts: number[] = [];
  doc.forEach((_node, offset) => starts.push(offset));
  let low = 0;
  let high = starts.length - 1;
  while (low < high) {
    const middle = (low + high) >> 1;
    const dom = editor.view.nodeDOM(starts[middle]);
    if (!(dom instanceof HTMLElement)) return null;
    if (dom.getBoundingClientRect().bottom < y) low = middle + 1;
    else high = middle;
  }
  const dom = editor.view.nodeDOM(starts[low]);
  if (!(dom instanceof HTMLElement)) return null;
  // Text blocks line up with their first line, other blocks with their top edge.
  const line = doc.nodeAt(starts[low])?.isTextblock ? parseFloat(getComputedStyle(dom).lineHeight) || buttonHeight : 0;
  return { pos: starts[low], top: dom.getBoundingClientRect().top - wrapper.getBoundingClientRect().top + (line ? (line - buttonHeight) / 2 : 6) };
}

/** Wraps the editor. On screens with a mouse, "+" and a grip appear beside the block under it. */
export function BlockHandles({ editor, disabled, children }: { editor: Editor | null; disabled: boolean; children: ReactNode }) {
  const wrapper = useRef<HTMLDivElement>(null);
  const [handle, setHandle] = useState<Handle | null>(null);
  const [menu, setMenu] = useState(false);
  const busy = useRef(false);

  useEffect(() => {
    busy.current = menu;
  }, [menu]);

  useEffect(() => {
    const element = wrapper.current;
    if (!editor || disabled || !element) return;
    let frame = 0;
    const onMove = (event: MouseEvent) => {
      if (busy.current || event.buttons) return;
      const y = event.clientY;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const found = findBlock(editor, y, element);
        setHandle((current) => (current?.pos === found?.pos && current?.top === found?.top ? current : found));
      });
    };
    const hide = () => {
      cancelAnimationFrame(frame);
      if (!busy.current) setHandle(null);
    };
    // Positions change while typing, so the buttons wait for the mouse to move again.
    const changed = () => {
      busy.current = false;
      setMenu(false);
      setHandle(null);
    };
    element.addEventListener("mousemove", onMove);
    element.addEventListener("mouseleave", hide);
    editor.on("update", changed);
    return () => {
      cancelAnimationFrame(frame);
      element.removeEventListener("mousemove", onMove);
      element.removeEventListener("mouseleave", hide);
      editor.off("update", changed);
    };
  }, [editor, disabled]);

  useEffect(() => {
    if (!menu) return;
    const close = (event: Event) => {
      if (event instanceof KeyboardEvent ? event.key === "Escape" : !(event.target as Element).closest?.(".ed-handles")) setMenu(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
    };
  }, [menu]);

  /** Starts on this block when it's an empty paragraph, otherwise on a new one below it. */
  function add() {
    if (!editor || !handle) return;
    const node = editor.state.doc.nodeAt(handle.pos);
    if (!node) return;
    const empty = node.type.name === "paragraph" && node.content.size === 0;
    const at = empty ? handle.pos : handle.pos + node.nodeSize;
    const chain = editor.chain();
    if (!empty) chain.insertContentAt(at, { type: "paragraph" });
    chain.setTextSelection(at + 1).focus().run();
    openBlockMenu();
  }

  function drag(event: DragEvent) {
    if (!editor || !handle || !startBlockDrag(editor, handle.pos, event.dataTransfer)) return event.preventDefault();
    setMenu(false);
    busy.current = true;
  }

  function endDrag() {
    busy.current = false;
    setHandle(null);
    if (editor) endBlockDrag(editor);
  }

  const act = (run: (editor: Editor, pos: number) => void) => () => {
    if (editor && handle) run(editor, handle.pos);
    setMenu(false);
  };

  return (
    <div ref={wrapper} className="ed-canvas">
      {children}
      {handle && !disabled && (
        <div className="ed-handles" style={{ top: handle.top }}>
          <button type="button" aria-label="Add a block below" title="Add a block below" onMouseDown={(event) => event.preventDefault()} onClick={add}><Plus size={17} /></button>
          <button type="button" className="ed-handle-grip" draggable aria-label="Move or change this block" aria-expanded={menu} title="Drag to move, click for more" onDragStart={drag} onDragEnd={endDrag} onClick={() => setMenu(!menu)}><GripVertical size={17} /></button>
          {menu && (
            <div className="ed-handle-menu">
              <button type="button" onClick={act((current, pos) => current.chain().focus().moveBlock(-1, pos).run())}><ArrowUp size={15} /> Move up</button>
              <button type="button" onClick={act((current, pos) => current.chain().focus().moveBlock(1, pos).run())}><ArrowDown size={15} /> Move down</button>
              <button type="button" onClick={act((current, pos) => current.commands.duplicateBlock(pos))}><Copy size={15} /> Duplicate</button>
              <button type="button" onClick={act((current, pos) => current.commands.deleteBlock(pos))}><Trash2 size={15} /> Delete</button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
