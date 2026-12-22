import type { JSONContent } from "@tiptap/core";
import { imageSize, type ImageSize } from "./image-size";

/** Pure helpers over the saved editor JSON. Safe in the browser and on the server. */

export const emptyDoc: JSONContent = { type: "doc", content: [{ type: "paragraph" }] };

export function walk(node: JSONContent | undefined, visit: (node: JSONContent) => void) {
  if (!node) return;
  visit(node);
  node.content?.forEach((child) => walk(child, visit));
}

export function nodeText(node: JSONContent): string {
  if (node.type === "text") return node.text ?? "";
  if (node.type === "hardBreak") return " ";
  return (node.content ?? []).map(nodeText).join("");
}

export function slugify(text: string, max = 75) {
  return text
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[’']/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, max)
    .replace(/-+$/g, "");
}

export const centreFocus = "50 50";

/** A cover focus point as "across down" in percent, or undefined for anything else. */
export function cleanFocus(value: unknown) {
  const match = typeof value === "string" ? value.match(/^(\d{1,3}) (\d{1,3})$/) : null;
  return match && Number(match[1]) <= 100 && Number(match[2]) <= 100 ? `${Number(match[1])} ${Number(match[2])}` : undefined;
}

/** The shape every cover is cropped to on cards. */
export const cardRatio = 1200 / 630;

/** CSS `object-position` that puts the focus point as near the middle of a card as the image allows. */
export function focusPosition(focus: string, image: { width: number; height: number }) {
  const [x, y] = (cleanFocus(focus) ?? centreFocus).split(" ").map((part) => Number(part) / 100);
  const ratio = image.width / image.height / cardRatio;
  // How much of the image the card shows along each side. Only one side is ever cropped.
  const along = (point: number, shown: number) => (shown >= 1 ? 50 : Math.round(Math.min(1, Math.max(0, (point - shown / 2) / (1 - shown))) * 1000) / 10);
  return `${along(x, 1 / ratio)}% ${along(y, ratio)}%`;
}

export type Heading = { level: number; text: string; id: string };

/** Headings in document order with unique ids. The renderer uses the same order. */
export function headingOutline(doc: JSONContent): Heading[] {
  const used = new Map<string, number>();
  const headings: Heading[] = [];
  walk(doc, (node) => {
    if (node.type !== "heading") return;
    const text = nodeText(node).trim();
    const base = slugify(text, 60) || "section";
    const count = used.get(base) ?? 0;
    used.set(base, count + 1);
    headings.push({ level: Number(node.attrs?.level ?? 2), text, id: count ? `${base}-${count + 1}` : base });
  });
  return headings;
}

export type ContentStats = {
  text: string;
  words: number;
  readingMinutes: number;
  headings: Heading[];
  firstParagraph: string;
  images: { src: string; alt: string; size: ImageSize | null; width: number }[];
  links: string[];
  videos: number;
  ctas: { label: string; href: string }[];
  faqs: { question: string; answer: string }[];
};

export function analyseContent(doc: JSONContent): ContentStats {
  const blocks: string[] = [];
  const images: ContentStats["images"] = [];
  const links: string[] = [];
  const ctas: ContentStats["ctas"] = [];
  const faqs: ContentStats["faqs"] = [];
  let firstParagraph = "";
  let videos = 0;

  walk(doc, (node) => {
    switch (node.type) {
      case "paragraph":
      case "heading": {
        const text = nodeText(node).trim();
        if (text) blocks.push(text);
        if (node.type === "paragraph" && !firstParagraph && text) firstParagraph = text;
        break;
      }
      case "image":
        images.push({ src: String(node.attrs?.src ?? ""), alt: String(node.attrs?.alt ?? "").trim(), size: imageSize(node.attrs?.size), width: Number(node.attrs?.width) || 0 });
        if (node.attrs?.href) links.push(String(node.attrs.href));
        break;
      case "youtube":
        videos += 1;
        break;
      case "ctaButton":
        ctas.push({ label: String(node.attrs?.label ?? ""), href: String(node.attrs?.href ?? "") });
        break;
      case "faq":
        for (const item of (node.attrs?.items ?? []) as ContentStats["faqs"]) {
          faqs.push(item);
          blocks.push(`${item.question} ${item.answer}`);
        }
        break;
      case "text":
        for (const mark of node.marks ?? []) if (mark.type === "link" && mark.attrs?.href) links.push(String(mark.attrs.href));
        break;
    }
  });

  const text = blocks.join("\n");
  const words = text.split(/\s+/).filter(Boolean).length;
  return {
    text,
    words,
    readingMinutes: Math.max(1, Math.round(words / 225)),
    headings: headingOutline(doc),
    firstParagraph,
    images,
    links,
    videos,
    ctas,
    faqs,
  };
}
