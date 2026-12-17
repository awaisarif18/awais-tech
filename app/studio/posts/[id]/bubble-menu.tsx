"use client";

import { NodeSelection } from "@tiptap/pm/state";
import { useEditorState, type Editor } from "@tiptap/react";
import { BubbleMenu } from "@tiptap/react/menus";
import { Bold, Code, Italic, Link2, Strikethrough } from "lucide-react";
import { useState, type ReactNode } from "react";
import { internalLinksListId } from "./node-views";

/** A small toolbar above selected text. */
export function SelectionMenu({ editor }: { editor: Editor }) {
  const [linking, setLinking] = useState(false);
  const [url, setUrl] = useState("");
  const [error, setError] = useState("");
  const state = useEditorState({
    editor,
    selector: ({ editor: current }) => ({
      bold: current.isActive("bold"), italic: current.isActive("italic"), strike: current.isActive("strike"), code: current.isActive("code"),
      link: current.isActive("link"), h2: current.isActive("heading", { level: 2 }), h3: current.isActive("heading", { level: 3 }),
    }),
  });

  const button = (label: string, active: boolean, onClick: () => void, children: ReactNode) => (
    <button type="button" className="ed-bubble-btn" aria-label={label} title={label} aria-pressed={active} onMouseDown={(event) => event.preventDefault()} onClick={onClick}>{children}</button>
  );

  function applyLink() {
    const value = url.trim();
    if (!value) editor.chain().focus().extendMarkRange("link").unsetLink().run();
    else if (!/^(https?:\/\/|mailto:|\/(?!\/))/.test(value)) return setError("Use https://…, mailto: or a site path like /rag-chatbots");
    else editor.chain().focus().extendMarkRange("link").setLink({ href: value }).run();
    setLinking(false);
    setError("");
  }

  return (
    <BubbleMenu
      editor={editor}
      className="ed-bubble"
      shouldShow={({ editor: current, state: view, from, to }) => current.isEditable && from !== to && !(view.selection instanceof NodeSelection) && !current.isActive("codeBlock")}
      options={{ placement: "top", offset: 8, onHide: () => { setLinking(false); setError(""); } }}
    >
      {linking ? (
        <form className="ed-bubble-link" onSubmit={(event) => { event.preventDefault(); applyLink(); }}>
          <input autoFocus type="text" list={internalLinksListId} value={url} placeholder="/page or https://…" aria-label="Link address" onChange={(event) => setUrl(event.target.value)} onKeyDown={(event) => { if (event.key === "Escape") setLinking(false); }} />
          <button type="submit" className="ed-bubble-btn ed-bubble-text">Apply</button>
          {error && <span className="ed-bubble-error">{error}</span>}
        </form>
      ) : (
        <>
          {button("Bold", state.bold, () => editor.chain().focus().toggleBold().run(), <Bold size={15} />)}
          {button("Italic", state.italic, () => editor.chain().focus().toggleItalic().run(), <Italic size={15} />)}
          {button("Strikethrough", state.strike, () => editor.chain().focus().toggleStrike().run(), <Strikethrough size={15} />)}
          {button("Inline code", state.code, () => editor.chain().focus().toggleCode().run(), <Code size={15} />)}
          <span className="ed-bubble-sep" aria-hidden="true" />
          {button("Heading 2", state.h2, () => editor.chain().focus().toggleHeading({ level: 2 }).run(), <span className="ed-bubble-text">H2</span>)}
          {button("Heading 3", state.h3, () => editor.chain().focus().toggleHeading({ level: 3 }).run(), <span className="ed-bubble-text">H3</span>)}
          <span className="ed-bubble-sep" aria-hidden="true" />
          {button("Link", state.link, () => { setUrl(String(editor.getAttributes("link").href ?? "")); setLinking(true); }, <Link2 size={15} />)}
        </>
      )}
    </BubbleMenu>
  );
}
