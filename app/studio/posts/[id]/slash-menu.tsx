"use client";

import type { ChainedCommands, Editor } from "@tiptap/react";
import {
  CirclePlay, ClipboardPaste, Heading2, Heading3, Heading4, ImagePlus, Images, Info, Lightbulb, List, ListOrdered, MessageCircleQuestion,
  Minus, MousePointerClick, Quote, SquareCode, Table, TriangleAlert, type LucideIcon,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { openToolbarBar } from "./toolbar";

type Item = { label: string; words: string; icon: LucideIcon; run: (chain: ChainedCommands) => void };
/** Opened by "+", there is no slash in the text and typing closes it. */
type Menu = { from: number; query: string; plus?: boolean };

const openMenuEvent = "studio:open-block-menu";
/** Shows every block at the cursor, which has to be in an empty paragraph. */
export const openBlockMenu = () => window.dispatchEvent(new Event(openMenuEvent));

/** The "/word" just before the cursor, in an ordinary paragraph. Lists, tables and callouts can't hold every block. */
function findSlash(editor: Editor): Menu | null {
  const { $from, empty } = editor.state.selection;
  if (!empty || !editor.isEditable || $from.depth !== 1 || $from.parent.type.name !== "paragraph") return null;
  const before = $from.parent.textBetween(0, $from.parentOffset, undefined, "\ufffc");
  const match = before.match(/(?:^|\s)\/([a-z0-9][a-z0-9 ]{0,23})?$/i);
  return match ? { from: $from.pos - (match[1]?.length ?? 0) - 1, query: match[1] ?? "" } : null;
}

/** Type "/" to insert any block without leaving the keyboard. */
export function SlashMenu({ editor, onPickImage, onPickGallery, onPasteMarkdown }: { editor: Editor; onPickImage: () => void; onPickGallery: () => void; onPasteMarkdown: () => void }) {
  const [menu, setMenu] = useState<(Menu & { left: number; top?: number; bottom?: number }) | null>(null);
  const [active, setActive] = useState(0);
  const list = useRef<HTMLDivElement>(null);
  // Where Escape closed the menu, so it stays closed for that slash.
  const dismissed = useRef<number | null>(null);

  const items = useMemo<Item[]>(() => {
    const callout = (tone: string) => (chain: ChainedCommands) => chain.focus().wrapIn("callout", { tone }).run();
    const heading = (level: 2 | 3 | 4) => (chain: ChainedCommands) => chain.focus().setHeading({ level }).run();
    return [
      { label: "Heading 2", words: "h2 section title", icon: Heading2, run: heading(2) },
      { label: "Heading 3", words: "h3 subheading title", icon: Heading3, run: heading(3) },
      { label: "Heading 4", words: "h4 subheading title", icon: Heading4, run: heading(4) },
      { label: "Image", words: "photo picture media screenshot", icon: ImagePlus, run: (chain) => { chain.run(); onPickImage(); } },
      { label: "Image gallery", words: "photos pictures side by side", icon: Images, run: (chain) => { chain.run(); onPickGallery(); } },
      { label: "Bulleted list", words: "ul points", icon: List, run: (chain) => chain.focus().toggleBulletList().run() },
      { label: "Numbered list", words: "ol steps ordered", icon: ListOrdered, run: (chain) => chain.focus().toggleOrderedList().run() },
      { label: "Table", words: "grid rows columns", icon: Table, run: (chain) => chain.focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run() },
      { label: "Quote", words: "blockquote", icon: Quote, run: (chain) => chain.focus().toggleBlockquote().run() },
      { label: "Note", words: "callout info box", icon: Info, run: callout("note") },
      { label: "Tip", words: "callout advice box", icon: Lightbulb, run: callout("tip") },
      { label: "Warning", words: "callout caution box", icon: TriangleAlert, run: callout("warning") },
      // No focus() here: the new block puts the cursor in its Label field, and the editor would take it back.
      { label: "Button", words: "cta link action", icon: MousePointerClick, run: (chain) => chain.insertContent({ type: "ctaButton", attrs: { label: "", href: "", variant: "primary" } }).run() },
      { label: "FAQ", words: "questions answers", icon: MessageCircleQuestion, run: (chain) => chain.focus().insertContent({ type: "faq", attrs: { items: [{ question: "", answer: "" }] } }).run() },
      { label: "YouTube video", words: "embed", icon: CirclePlay, run: (chain) => { chain.run(); openToolbarBar("youtube"); } },
      { label: "Code block", words: "snippet pre", icon: SquareCode, run: (chain) => chain.focus().setCodeBlock().run() },
      { label: "Divider", words: "line rule hr separator", icon: Minus, run: (chain) => chain.focus().setHorizontalRule().run() },
      { label: "Paste Markdown", words: "import md", icon: ClipboardPaste, run: (chain) => { chain.run(); onPasteMarkdown(); } },
    ];
  }, [onPickImage, onPickGallery, onPasteMarkdown]);

  const query = menu?.query;
  const matches = useMemo(() => {
    if (query === undefined) return [];
    const typed = query.toLowerCase().split(" ").filter(Boolean);
    return items.filter((item) => {
      const own = `${item.label} ${item.words}`.toLowerCase().split(" ");
      return typed.every((word) => own.some((candidate) => candidate.startsWith(word)));
    });
  }, [items, query]);
  const open = menu !== null && matches.length > 0;

  useEffect(() => {
    const place = (found: Menu) => {
      const { left, top, bottom } = editor.view.coordsAtPos(found.from);
      const x = Math.max(8, Math.min(left, window.innerWidth - 288));
      return bottom + 330 > window.innerHeight && top > 330 ? { ...found, left: x, bottom: window.innerHeight - top + 6 } : { ...found, left: x, top: bottom + 6 };
    };
    // Opens only when something was typed, not when the cursor lands next to an old slash.
    const typed = () => {
      const found = findSlash(editor);
      if (!found) dismissed.current = null;
      setActive(0);
      setMenu(found && found.from !== dismissed.current ? place(found) : null);
    };
    const moved = () => setMenu((current) => (current && (current.plus ? editor.state.selection.from : findSlash(editor)?.from) === current.from ? current : null));
    const plus = () => {
      setActive(0);
      setMenu(place({ from: editor.state.selection.from, query: "", plus: true }));
    };
    const scrolled = (event: Event) => {
      if (!list.current?.contains(event.target as Node)) setMenu((current) => current && place(current));
    };
    const close = () => setMenu(null);
    editor.on("update", typed);
    editor.on("selectionUpdate", moved);
    editor.on("blur", close);
    window.addEventListener(openMenuEvent, plus);
    window.addEventListener("scroll", scrolled, { capture: true, passive: true });
    return () => {
      editor.off("update", typed);
      editor.off("selectionUpdate", moved);
      editor.off("blur", close);
      window.removeEventListener(openMenuEvent, plus);
      window.removeEventListener("scroll", scrolled, { capture: true });
    };
  }, [editor]);

  useEffect(() => {
    if (!open || !menu) return;
    const dom = editor.view.dom;
    const onKey = (event: KeyboardEvent) => {
      if (event.isComposing || event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.key === "ArrowDown") setActive((active + 1) % matches.length);
      else if (event.key === "ArrowUp") setActive((active + matches.length - 1) % matches.length);
      else if (event.key === "Enter" || event.key === "Tab") choose(matches[active]);
      else if (event.key === "Escape") {
        if (!menu.plus) dismissed.current = menu.from;
        setMenu(null);
      } else return;
      event.preventDefault();
      event.stopPropagation();
    };
    // Before the editor sees the key, or Enter would start a new line.
    dom.addEventListener("keydown", onKey, { capture: true });
    list.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: "nearest" });
    return () => dom.removeEventListener("keydown", onKey, { capture: true });
  });

  function choose(item: Item) {
    if (!menu) return;
    setMenu(null);
    item.run(editor.chain().deleteRange({ from: menu.from, to: editor.state.selection.from }));
  }

  if (!open || !menu) return null;
  return (
    <div ref={list} className="slash-menu" role="listbox" aria-label="Insert a block" style={{ left: menu.left, top: menu.top, bottom: menu.bottom }}>
      {matches.map((item, index) => (
        <div
          key={item.label}
          role="option"
          aria-selected={index === active}
          className="slash-item"
          onMouseMove={() => { if (index !== active) setActive(index); }}
          onMouseDown={(event) => { event.preventDefault(); choose(item); }}
        >
          <item.icon size={17} aria-hidden="true" /> {item.label}
        </div>
      ))}
    </div>
  );
}
