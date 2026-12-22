"use client";

import { isValidYoutubeUrl } from "@tiptap/extension-youtube";
import { useEditorState, type Editor } from "@tiptap/react";
import {
  Bold, ClipboardPaste, Code, Columns3, Heading2, Heading3, Heading4, ImagePlus, Images, Italic, Link2, List, ListOrdered, Megaphone, MessageCircleQuestion,
  Minus, Pilcrow, Quote, Redo2, Rows3, SquareCode, Strikethrough, Table, Trash2, Underline, Undo2, CirclePlay,
} from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { LinkInput } from "./link-input";

type Bar = "link" | "youtube" | null;

const openBarEvent = "studio:open-bar";
/** Opens the link or video field from elsewhere in the editor. */
export const openToolbarBar = (bar: "link" | "youtube") => window.dispatchEvent(new CustomEvent(openBarEvent, { detail: bar }));

function ToolButton({ label, active, disabled, onClick, children }: { label: string; active?: boolean; disabled?: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" className="ed-tool" aria-label={label} title={label} aria-pressed={active} disabled={disabled} onMouseDown={(event) => event.preventDefault()} onClick={onClick}>
      {children}
    </button>
  );
}

export const selectedText = (editor: Editor) => editor.state.doc.textBetween(editor.state.selection.from, editor.state.selection.to, " ");

export function Toolbar({ editor, onPickImage, onPickGallery, onPasteMarkdown }: { editor: Editor; onPickImage: () => void; onPickGallery: () => void; onPasteMarkdown: () => void }) {
  const [bar, setBar] = useState<Bar>(null);
  const [value, setValue] = useState("");
  const [error, setError] = useState("");
  const input = useRef<HTMLInputElement>(null);

  const state = useEditorState({
    editor,
    selector: ({ editor }) => ({
      paragraph: editor.isActive("paragraph"),
      h2: editor.isActive("heading", { level: 2 }),
      h3: editor.isActive("heading", { level: 3 }),
      h4: editor.isActive("heading", { level: 4 }),
      bold: editor.isActive("bold"),
      italic: editor.isActive("italic"),
      underline: editor.isActive("underline"),
      strike: editor.isActive("strike"),
      code: editor.isActive("code"),
      link: editor.isActive("link"),
      bullet: editor.isActive("bulletList"),
      ordered: editor.isActive("orderedList"),
      quote: editor.isActive("blockquote"),
      codeBlock: editor.isActive("codeBlock"),
      callout: editor.isActive("callout"),
      table: editor.isActive("table"),
      canUndo: editor.can().undo(),
      canRedo: editor.can().redo(),
    }),
  });

  function open(next: Bar) {
    setError("");
    setValue(next === "link" ? String(editor.getAttributes("link").href ?? "") : "");
    setBar(bar === next ? null : next);
    setTimeout(() => input.current?.focus());
  }

  useEffect(() => {
    const show = (event: Event) => {
      const next = (event as CustomEvent<"link" | "youtube">).detail;
      // The field has to exist before it can take the cursor. Otherwise typing replaces the selected text.
      flushSync(() => {
        setError("");
        setValue(next === "link" ? String(editor.getAttributes("link").href ?? "") : "");
        setBar(next);
      });
      input.current?.focus();
    };
    window.addEventListener(openBarEvent, show);
    return () => window.removeEventListener(openBarEvent, show);
  }, [editor]);

  function apply(chosen = value) {
    const url = chosen.trim();
    if (bar === "link") {
      if (!url) editor.chain().focus().extendMarkRange("link").unsetLink().run();
      else if (!/^(https?:\/\/|mailto:|\/(?!\/))/.test(url)) return setError("Use a full https:// link, a mailto: link or a site path such as /rag-chatbots.");
      else editor.chain().focus().extendMarkRange("link").setLink({ href: url }).run();
    } else if (bar === "youtube") {
      if (!isValidYoutubeUrl(url)) return setError("Paste a YouTube video link.");
      editor.chain().focus().setYoutubeVideo({ src: url }).run();
    }
    setBar(null);
  }

  const chain = () => editor.chain().focus();

  return (
    <div className="ed-toolbar" role="toolbar" aria-label="Formatting">
      <div className="ed-tool-group">
        <ToolButton label="Paragraph" active={state.paragraph} onClick={() => chain().setParagraph().run()}><Pilcrow size={17} /></ToolButton>
        <ToolButton label="Heading 2" active={state.h2} onClick={() => chain().toggleHeading({ level: 2 }).run()}><Heading2 size={17} /></ToolButton>
        <ToolButton label="Heading 3" active={state.h3} onClick={() => chain().toggleHeading({ level: 3 }).run()}><Heading3 size={17} /></ToolButton>
        <ToolButton label="Heading 4" active={state.h4} onClick={() => chain().toggleHeading({ level: 4 }).run()}><Heading4 size={17} /></ToolButton>
      </div>
      <div className="ed-tool-group">
        <ToolButton label="Bold" active={state.bold} onClick={() => chain().toggleBold().run()}><Bold size={17} /></ToolButton>
        <ToolButton label="Italic" active={state.italic} onClick={() => chain().toggleItalic().run()}><Italic size={17} /></ToolButton>
        <ToolButton label="Underline" active={state.underline} onClick={() => chain().toggleUnderline().run()}><Underline size={17} /></ToolButton>
        <ToolButton label="Strikethrough" active={state.strike} onClick={() => chain().toggleStrike().run()}><Strikethrough size={17} /></ToolButton>
        <ToolButton label="Inline code" active={state.code} onClick={() => chain().toggleCode().run()}><Code size={17} /></ToolButton>
        <ToolButton label="Link" active={state.link} onClick={() => open("link")}><Link2 size={17} /></ToolButton>
      </div>
      <div className="ed-tool-group">
        <ToolButton label="Bulleted list" active={state.bullet} onClick={() => chain().toggleBulletList().run()}><List size={17} /></ToolButton>
        <ToolButton label="Numbered list" active={state.ordered} onClick={() => chain().toggleOrderedList().run()}><ListOrdered size={17} /></ToolButton>
        <ToolButton label="Quote" active={state.quote} onClick={() => chain().toggleBlockquote().run()}><Quote size={17} /></ToolButton>
        <ToolButton label="Code block" active={state.codeBlock} onClick={() => chain().toggleCodeBlock().run()}><SquareCode size={17} /></ToolButton>
        <ToolButton label="Divider" onClick={() => chain().setHorizontalRule().run()}><Minus size={17} /></ToolButton>
      </div>
      <div className="ed-tool-group">
        <ToolButton label="Image" onClick={onPickImage}><ImagePlus size={17} /></ToolButton>
        <ToolButton label="Image gallery" onClick={onPickGallery}><Images size={17} /></ToolButton>
        <ToolButton label="YouTube video" onClick={() => open("youtube")}><CirclePlay size={17} /></ToolButton>
        <ToolButton label="Table" active={state.table} onClick={() => chain().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()}><Table size={17} /></ToolButton>
        <ToolButton label="Callout" active={state.callout} onClick={() => (state.callout ? chain().lift("callout").run() : chain().wrapIn("callout").run())}><Megaphone size={17} /></ToolButton>
        {/* No focus() here: the new block puts the cursor in its Label field, and the editor would take it back. */}
        <ToolButton label="Button" onClick={() => editor.chain().insertContent({ type: "ctaButton", attrs: { label: "", href: "", variant: "primary" } }).run()}>
          <span className="ed-tool-text">Button</span>
        </ToolButton>
        <ToolButton label="FAQ" onClick={() => chain().insertContent({ type: "faq", attrs: { items: [{ question: "", answer: "" }] } }).run()}><MessageCircleQuestion size={17} /></ToolButton>
        <ToolButton label="Paste Markdown" onClick={onPasteMarkdown}><ClipboardPaste size={17} /></ToolButton>
      </div>
      {state.table && (
        <div className="ed-tool-group">
          <ToolButton label="Add row below" onClick={() => chain().addRowAfter().run()}><Rows3 size={17} /></ToolButton>
          <ToolButton label="Add column right" onClick={() => chain().addColumnAfter().run()}><Columns3 size={17} /></ToolButton>
          <ToolButton label="Delete row" onClick={() => chain().deleteRow().run()}><span className="ed-tool-text">−Row</span></ToolButton>
          <ToolButton label="Delete column" onClick={() => chain().deleteColumn().run()}><span className="ed-tool-text">−Col</span></ToolButton>
          <ToolButton label="Delete table" onClick={() => chain().deleteTable().run()}><Trash2 size={17} /></ToolButton>
        </div>
      )}
      <div className="ed-tool-group">
        <ToolButton label="Undo" disabled={!state.canUndo} onClick={() => chain().undo().run()}><Undo2 size={17} /></ToolButton>
        <ToolButton label="Redo" disabled={!state.canRedo} onClick={() => chain().redo().run()}><Redo2 size={17} /></ToolButton>
      </div>

      {bar && (
        <form className="ed-inline-bar" onSubmit={(event) => { event.preventDefault(); apply(); }}>
          {bar === "link" ? (
            <LinkInput
              inputRef={input}
              value={value}
              onChange={setValue}
              onPick={apply}
              onEscape={() => setBar(null)}
              placeholder="Search your pages and posts, or paste a link"
              label="Link address"
              hint={selectedText(editor)}
            />
          ) : (
            <input
              ref={input}
              type="text"
              value={value}
              onChange={(event) => setValue(event.target.value)}
              placeholder="https://www.youtube.com/watch?v=…"
              onKeyDown={(event) => { if (event.key === "Escape") setBar(null); }}
            />
          )}
          <button className="studio-button studio-button--primary">{bar === "link" ? "Apply" : "Embed"}</button>
          {bar === "link" && state.link && <button type="button" className="studio-button" onClick={() => { editor.chain().focus().extendMarkRange("link").unsetLink().run(); setBar(null); }}>Remove link</button>}
          <button type="button" className="studio-button studio-button--ghost" onClick={() => setBar(null)}>Cancel</button>
          {error && <span className="studio-alert studio-alert--error">{error}</span>}
        </form>
      )}
    </div>
  );
}
