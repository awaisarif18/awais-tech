"use client";

import { NodeViewContent, NodeViewWrapper, type Editor, type ReactNodeViewProps } from "@tiptap/react";
import { GripVertical } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { galleryLimit, type CalloutTone, type CtaVariant, type FaqItem } from "../../../lib/blog/extensions";
import { LinkInput } from "./link-input";

/**
 * Only this grip drags a block. Making the whole block draggable stops the mouse
 * from placing the cursor or selecting text in the block's fields.
 */
function DragHandle() {
  return (
    <span className="ed-grip" contentEditable={false} draggable data-drag-handle title="Drag to move" aria-hidden="true">
      <GripVertical size={14} />
    </span>
  );
}

/** Same rule as the public page: site paths, https links and email addresses. */
function validHref(href: string) {
  const value = href.trim();
  if (/^\/(?!\/)/.test(value)) return true;
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:" || url.protocol === "mailto:";
  } catch {
    return false;
  }
}

/** Asks the editor to open the media library and put the chosen image at this position. */
export const replaceImageEvent = "studio:replace-image";

/** Asks for one more image for the gallery at this position. */
export const addToGalleryEvent = "studio:add-to-gallery";

export function GalleryView({ node, editor, updateAttributes, getPos, deleteNode, selected }: ReactNodeViewProps) {
  function split() {
    const pos = getPos();
    if (pos === undefined) return;
    editor.chain().focus().command(({ tr }) => {
      tr.replaceWith(pos, pos + node.nodeSize, node.children);
      return true;
    }).run();
  }
  return (
    <NodeViewWrapper className={`ed-block ed-gallery${selected ? " is-selected" : ""}`}>
      <div className="ed-block-title" contentEditable={false}>
        <span><DragHandle /> Gallery</span>
        <span className="ed-block-actions">
          {node.childCount < galleryLimit && <button type="button" className="ed-block-edit" onClick={() => window.dispatchEvent(new CustomEvent(addToGalleryEvent, { detail: { pos: getPos() } }))}>Add image</button>}
          <button type="button" className="ed-block-edit" aria-pressed={node.attrs.size === "wide"} onClick={() => updateAttributes({ size: node.attrs.size ? null : "wide" })}>{node.attrs.size ? "Make normal width" : "Make wide"}</button>
          <button type="button" className="ed-block-edit" onClick={split}>Separate</button>
          <button type="button" onClick={() => deleteNode()} aria-label="Remove gallery">Remove</button>
        </span>
      </div>
      <NodeViewContent className="ed-gallery-images" />
    </NodeViewWrapper>
  );
}

/** Swaps an image in a gallery with the one before or after it. */
function swapInGallery(editor: Editor, pos: number, direction: -1 | 1) {
  editor.chain().focus().command(({ tr }) => {
    const $pos = tr.doc.resolve(pos);
    const index = $pos.index();
    const gallery = $pos.parent;
    if (gallery.type.name !== "gallery" || index + direction < 0 || index + direction >= gallery.childCount) return false;
    const images = [...gallery.children];
    [images[index], images[index + direction]] = [images[index + direction], images[index]];
    tr.replaceWith($pos.start(), $pos.end(), images);
    return true;
  }).run();
}

export function ImageView({ node, editor, updateAttributes, selected, getPos, deleteNode }: ReactNodeViewProps) {
  const alt = String(node.attrs.alt ?? "");
  const href = String(node.attrs.href ?? "");
  if (node.attrs.missing || !node.attrs.src) {
    return (
      <NodeViewWrapper className={`ed-block${selected ? " is-selected" : ""}`} >
        <div contentEditable={false} className="ed-missing">
          <strong><DragHandle /> Missing image</strong>
          <code>{String(node.attrs.missing ?? "No file")}</code>
          {alt && <span className="studio-hint">Alt text: {alt}</span>}
          <div className="studio-toolbar-row">
            <button type="button" className="studio-button studio-button--primary" onClick={() => window.dispatchEvent(new CustomEvent(replaceImageEvent, { detail: { pos: getPos() } }))}>Choose from library</button>
            <button type="button" className="studio-button studio-button--ghost" onClick={() => deleteNode()}>Remove</button>
          </div>
          <small className="studio-hint">The post can’t be published until this is replaced or removed.</small>
        </div>
      </NodeViewWrapper>
    );
  }
  return (
    <NodeViewWrapper className={`ed-block ed-image${selected ? " is-selected" : ""}`}>
      <div className="ed-block-title" contentEditable={false}>
        <span><DragHandle /> Image</span>
        <span className="ed-block-actions">
          {/* Shown only inside a gallery. */}
          <button type="button" className="ed-block-edit ed-in-gallery" aria-label="Move image left" onClick={() => swapInGallery(editor, getPos()!, -1)}>←</button>
          <button type="button" className="ed-block-edit ed-in-gallery" aria-label="Move image right" onClick={() => swapInGallery(editor, getPos()!, 1)}>→</button>
          <button type="button" className="ed-block-edit" onClick={() => window.dispatchEvent(new CustomEvent(replaceImageEvent, { detail: { pos: getPos() } }))}>Replace</button>
          <button type="button" onClick={() => deleteNode()} aria-label="Remove image">Remove</button>
        </span>
      </div>
      {/* eslint-disable-next-line @next/next/no-img-element -- editor preview */}
      <img src={node.attrs.src} alt={alt} draggable={false} />
      <input
        className="ed-caption"
        contentEditable={false}
        type="text"
        aria-label="Caption"
        value={node.attrs.title ?? ""}
        maxLength={300}
        placeholder="Write a caption (optional)"
        onChange={(event) => updateAttributes({ title: event.target.value || null })}
      />
      <div className="ed-block-fields" contentEditable={false}>
        <label>
          <span>Alt text {!alt.trim() && <b className="ed-required">Required</b>}</span>
          <input type="text" value={alt} maxLength={300} placeholder="Describe what the image shows" onChange={(event) => updateAttributes({ alt: event.target.value })} />
        </label>
        <div className="ed-image-options">
          <label className="ed-image-width">
            <span>Width</span>
            <select value={node.attrs.size ?? ""} onChange={(event) => updateAttributes({ size: event.target.value || null })}>
              <option value="">Normal</option>
              <option value="wide">Wide: the whole article</option>
              <option value="full">Full: edge to edge</option>
            </select>
          </label>
          <label>
            <span>Link (optional)</span>
            <LinkInput
              value={href}
              hint={alt}
              placeholder="Opens full size unless you add a link"
              onChange={(value) => updateAttributes({ href: value || null })}
              onPick={(value) => updateAttributes({ href: value })}
              onBlur={(value) => updateAttributes({ href: value.trim() || null })}
            />
            {href && !validHref(href) && <small className="ed-required">Use a site path like /rag-chatbots or a full https:// link.</small>}
          </label>
        </div>
      </div>
    </NodeViewWrapper>
  );
}

export function CalloutView({ node, updateAttributes }: ReactNodeViewProps) {
  const tone = node.attrs.tone as CalloutTone;
  return (
    <NodeViewWrapper as="aside" className={`ed-callout ed-callout--${tone}`}>
      <select contentEditable={false} value={tone} onChange={(event) => updateAttributes({ tone: event.target.value })} aria-label="Callout type">
        <option value="note">Note</option>
        <option value="tip">Tip</option>
        <option value="warning">Warning</option>
      </select>
      <NodeViewContent className="ed-callout-body" />
    </NodeViewWrapper>
  );
}

export function CtaView({ node, updateAttributes, deleteNode, selected }: ReactNodeViewProps) {
  const variant = node.attrs.variant as CtaVariant;
  const label = String(node.attrs.label ?? "");
  const href = String(node.attrs.href ?? "");
  const complete = Boolean(label.trim()) && validHref(href);
  // New or unfinished buttons open with their fields; finished ones show as they will on the blog.
  const [editing, setEditing] = useState(!complete);
  const [tried, setTried] = useState(false);
  const labelInput = useRef<HTMLInputElement>(null);

  // A new, empty button: put the cursor in Label. The editor takes focus back right after
  // inserting a block, so wait until it has, or the typing lands in the paragraph below.
  useEffect(() => {
    if (label || href) return;
    // The block is drawn off-page first and attached a moment later, so retry briefly.
    let tries = 0;
    let timer = 0;
    const focus = () => {
      const input = labelInput.current;
      if (input?.isConnected) {
        input.focus();
        if (document.activeElement === input) return;
      }
      if ((tries += 1) < 15) timer = window.setTimeout(focus, 40);
    };
    timer = window.setTimeout(focus, 40);
    return () => window.clearTimeout(timer);
    // Only when the block first appears.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!editing) {
    return (
      <NodeViewWrapper className={`ed-block ed-cta ed-cta--preview${selected ? " is-selected" : ""}`}>
        <div className="ed-block-title" contentEditable={false}>
          <span><DragHandle /> Button</span>
          <span className="ed-block-actions">
            <button type="button" className="ed-block-edit" onClick={() => setEditing(true)}>Edit</button>
            <button type="button" onClick={deleteNode} aria-label="Remove button">Remove</button>
          </span>
        </div>
        <p className="post-cta ed-cta-sample" contentEditable={false}>
          <span className={`action${variant === "primary" ? " action--primary" : ""}`}>{label}</span>
          <small className="ed-cta-target">→ {href}</small>
        </p>
      </NodeViewWrapper>
    );
  }

  return (
    <NodeViewWrapper className={`ed-block ed-cta${selected ? " is-selected" : ""}`}>
      <div className="ed-block-title" contentEditable={false}>
        <span><DragHandle /> Button</span>
        <button type="button" onClick={deleteNode} aria-label="Remove button">Remove</button>
      </div>
      <form
        className="ed-block-fields ed-block-fields--row"
        contentEditable={false}
        onSubmit={(event) => {
          event.preventDefault();
          setTried(true);
          if (complete) {
            updateAttributes({ label: label.trim(), href: href.trim() });
            setEditing(false);
          }
        }}
      >
        <label>
          <span>Label</span>
          <input ref={labelInput} type="text" value={label} maxLength={60} placeholder="Try the live app" onChange={(event) => updateAttributes({ label: event.target.value })} />
        </label>
        <label>
          <span>Link</span>
          <LinkInput
            value={href}
            hint={label}
            placeholder="Search your pages, or https://…"
            onChange={(value) => updateAttributes({ href: value })}
            onPick={(value) => updateAttributes({ href: value })}
            onBlur={(value) => updateAttributes({ href: value.trim() })}
          />
        </label>
        <label>
          <span>Style</span>
          <select value={variant} onChange={(event) => updateAttributes({ variant: event.target.value })}>
            <option value="primary">Primary (orange)</option>
            <option value="secondary">Secondary (dark)</option>
          </select>
        </label>
        <div className="ed-cta-done">
          {tried && !complete && <span className="ed-required">{label.trim() ? "Use a site path like /rag-chatbots or a full https:// link." : "Add a label."}</span>}
          <button type="submit" className="studio-button studio-button--primary">Done</button>
        </div>
      </form>
    </NodeViewWrapper>
  );
}

export function FaqView({ node, updateAttributes, deleteNode, selected }: ReactNodeViewProps) {
  const items = (node.attrs.items ?? []) as FaqItem[];
  const set = (next: FaqItem[]) => updateAttributes({ items: next });
  return (
    <NodeViewWrapper className={`ed-block ed-faq${selected ? " is-selected" : ""}`}>
      <div className="ed-block-title" contentEditable={false}><span><DragHandle /> FAQ</span> <button type="button" onClick={deleteNode} aria-label="Remove FAQ">Remove</button></div>
      <div className="ed-block-fields" contentEditable={false}>
        {items.map((item, index) => (
          <fieldset key={index} className="ed-faq-item">
            <label>
              <span>Question {index + 1}</span>
              <input type="text" value={item.question} maxLength={200} onChange={(event) => set(items.map((other, i) => (i === index ? { ...other, question: event.target.value } : other)))} />
            </label>
            <label>
              <span>Answer</span>
              <textarea rows={3} value={item.answer} maxLength={1200} onChange={(event) => set(items.map((other, i) => (i === index ? { ...other, answer: event.target.value } : other)))} />
            </label>
            {items.length > 1 && <button type="button" className="studio-button studio-button--ghost" onClick={() => set(items.filter((_, i) => i !== index))}>Remove question</button>}
          </fieldset>
        ))}
        <button type="button" className="studio-button" onClick={() => set([...items, { question: "", answer: "" }])}>Add question</button>
      </div>
    </NodeViewWrapper>
  );
}
