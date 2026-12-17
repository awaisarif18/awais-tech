"use client";

import { NodeViewContent, NodeViewWrapper, type ReactNodeViewProps } from "@tiptap/react";
import type { CalloutTone, CtaVariant, FaqItem } from "../../../lib/blog/extensions";

export const internalLinksListId = "studio-internal-links";

/** Asks the editor to open the media library and put the chosen image at this position. */
export const replaceImageEvent = "studio:replace-image";

export function ImageView({ node, updateAttributes, selected, getPos, deleteNode }: ReactNodeViewProps) {
  const alt = String(node.attrs.alt ?? "");
  if (node.attrs.missing || !node.attrs.src) {
    return (
      <NodeViewWrapper className={`ed-block${selected ? " is-selected" : ""}`} data-drag-handle>
        <div contentEditable={false} className="ed-missing">
          <strong>Missing image</strong>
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
    <NodeViewWrapper className={`ed-block ed-image${selected ? " is-selected" : ""}`} data-drag-handle>
      {/* eslint-disable-next-line @next/next/no-img-element -- editor preview */}
      <img src={node.attrs.src} alt={alt} draggable={false} />
      <div className="ed-block-fields" contentEditable={false}>
        <label>
          <span>Alt text {!alt.trim() && <b className="ed-required">Required</b>}</span>
          <input type="text" value={alt} maxLength={300} placeholder="Describe what the image shows" onChange={(event) => updateAttributes({ alt: event.target.value })} />
        </label>
        <label>
          <span>Caption (optional)</span>
          <input type="text" value={node.attrs.title ?? ""} maxLength={300} onChange={(event) => updateAttributes({ title: event.target.value || null })} />
        </label>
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
  return (
    <NodeViewWrapper className={`ed-block ed-cta${selected ? " is-selected" : ""}`} data-drag-handle>
      <div className="ed-block-title" contentEditable={false}>Button <button type="button" onClick={deleteNode} aria-label="Remove button">Remove</button></div>
      <div className="ed-block-fields ed-block-fields--row" contentEditable={false}>
        <label>
          <span>Label</span>
          <input type="text" value={node.attrs.label} maxLength={60} onChange={(event) => updateAttributes({ label: event.target.value })} />
        </label>
        <label>
          <span>Link</span>
          <input type="text" list={internalLinksListId} value={node.attrs.href} placeholder="/rag-chatbots or https://…" onChange={(event) => updateAttributes({ href: event.target.value.trim() })} />
        </label>
        <label>
          <span>Style</span>
          <select value={variant} onChange={(event) => updateAttributes({ variant: event.target.value })}>
            <option value="primary">Primary</option>
            <option value="secondary">Secondary</option>
          </select>
        </label>
      </div>
    </NodeViewWrapper>
  );
}

export function FaqView({ node, updateAttributes, deleteNode, selected }: ReactNodeViewProps) {
  const items = (node.attrs.items ?? []) as FaqItem[];
  const set = (next: FaqItem[]) => updateAttributes({ items: next });
  return (
    <NodeViewWrapper className={`ed-block ed-faq${selected ? " is-selected" : ""}`} data-drag-handle>
      <div className="ed-block-title" contentEditable={false}>FAQ <button type="button" onClick={deleteNode} aria-label="Remove FAQ">Remove</button></div>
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
