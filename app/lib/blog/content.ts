import type { JSONContent } from "@tiptap/core";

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
  images: { src: string; alt: string }[];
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
        images.push({ src: String(node.attrs?.src ?? ""), alt: String(node.attrs?.alt ?? "").trim() });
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
