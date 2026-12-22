import { mergeAttributes, Node, type Extensions } from "@tiptap/core";
import Image from "@tiptap/extension-image";
import { TableKit } from "@tiptap/extension-table";
import Youtube from "@tiptap/extension-youtube";
import StarterKit from "@tiptap/starter-kit";
import { imageSize } from "./image-size";

/** Used by both the editor and the server renderer, so saved JSON always matches the schema. */

export type FaqItem = { question: string; answer: string };
export type CtaVariant = "primary" | "secondary";
export type CalloutTone = "note" | "warning" | "tip";

export const Callout = Node.create({
  name: "callout",
  group: "block",
  content: "paragraph+",
  defining: true,
  addAttributes() {
    return {
      tone: {
        default: "note" satisfies CalloutTone,
        parseHTML: (element) => element.getAttribute("data-tone") ?? "note",
        renderHTML: (attributes) => ({ "data-tone": attributes.tone }),
      },
    };
  },
  parseHTML() {
    return [{ tag: "aside[data-callout]" }];
  },
  renderHTML({ HTMLAttributes }) {
    return ["aside", mergeAttributes(HTMLAttributes, { "data-callout": "", class: "post-callout" }), 0];
  },
});

export const CtaButton = Node.create({
  name: "ctaButton",
  group: "block",
  atom: true,
  draggable: true,
  addAttributes() {
    return {
      label: { default: "Book a Discovery Call" },
      href: { default: "" },
      variant: { default: "primary" satisfies CtaVariant },
    };
  },
  parseHTML() {
    return [{ tag: "div[data-cta]" }];
  },
  renderHTML({ HTMLAttributes, node }) {
    return ["div", mergeAttributes({ "data-cta": "" }), ["a", { href: HTMLAttributes.href }, node.attrs.label]];
  },
});

export const Faq = Node.create({
  name: "faq",
  group: "block",
  atom: true,
  draggable: true,
  addAttributes() {
    return {
      items: {
        default: [{ question: "", answer: "" }] satisfies FaqItem[],
        parseHTML: (element) => JSON.parse(element.getAttribute("data-items") ?? "[]"),
        renderHTML: (attributes) => ({ "data-items": JSON.stringify(attributes.items) }),
      },
    };
  },
  parseHTML() {
    return [{ tag: "div[data-faq]" }];
  },
  renderHTML({ HTMLAttributes }) {
    return ["div", mergeAttributes(HTMLAttributes, { "data-faq": "" })];
  },
});

export const BlogImage = Image.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      width: { default: null },
      height: { default: null },
      /** Set by Markdown import when an image couldn't be found: the original path. Never rendered. */
      missing: { default: null, rendered: false },
      /** "wide" or "full". Null is the normal width. */
      size: {
        default: null,
        parseHTML: (element) => imageSize(element.getAttribute("data-size")),
        renderHTML: (attributes) => (attributes.size ? { "data-size": attributes.size } : {}),
      },
      /** Where the image leads when clicked. Null opens it full size. */
      href: {
        default: null,
        parseHTML: (element) => element.getAttribute("data-href"),
        renderHTML: (attributes) => (attributes.href ? { "data-href": attributes.href } : {}),
      },
    };
  },
}).configure({ inline: false, allowBase64: false });

export const galleryLimit = 3;

/** Two or three images side by side. */
export const Gallery = Node.create({
  name: "gallery",
  group: "block",
  content: `image{1,${galleryLimit}}`,
  isolating: true,
  addAttributes() {
    return {
      /** "wide", or null for the text column. */
      size: {
        default: null,
        parseHTML: (element) => (element.getAttribute("data-size") === "wide" ? "wide" : null),
        renderHTML: (attributes) => (attributes.size ? { "data-size": attributes.size } : {}),
      },
    };
  },
  parseHTML() {
    return [{ tag: "div[data-gallery]" }];
  },
  renderHTML({ HTMLAttributes }) {
    return ["div", mergeAttributes(HTMLAttributes, { "data-gallery": "" }), 0];
  },
});

export function blogExtensions(): Extensions {
  return [
    StarterKit.configure({
      heading: { levels: [2, 3, 4] },
      link: {
        openOnClick: false,
        autolink: true,
        defaultProtocol: "https",
        protocols: ["http", "https", "mailto"],
        HTMLAttributes: { rel: null, target: null },
      },
    }),
    BlogImage,
    Gallery,
    Youtube.configure({ nocookie: true, controls: true, allowFullscreen: true, width: 640, height: 360 }),
    TableKit.configure({ table: { resizable: false } }),
    Callout,
    CtaButton,
    Faq,
  ];
}
