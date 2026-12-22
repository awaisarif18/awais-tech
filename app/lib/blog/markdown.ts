import "server-only";
import { getSchema, type JSONContent } from "@tiptap/core";
import { Node as PMNode } from "@tiptap/pm/model";
import { MarkdownManager } from "@tiptap/markdown";
import YAML from "yaml";
import { siteUrl } from "../../content/seo";
import { analyseContent, nodeText, walk } from "./content";
import { blogExtensions, galleryLimit } from "./extensions";

/*
 * Markdown <-> editor content. One converter for the Import window, Paste Markdown,
 * "Download as Markdown" and, later, the drafts API and the YouTube worker.
 */

export class MarkdownError extends Error {}

export type ResolvedImage = { src: string; width: number; height: number; alt: string };
/** Turns an image reference from the file into a library image, or null when it can't be found. */
export type ImageResolver = (src: string) => Promise<ResolvedImage | null>;

export type ImportReport = {
  words: number;
  imagesAdded: number;
  imagesReused: number;
  missingImages: string[];
  htmlRemoved: number;
  warnings: string[];
};

export type ImportedFields = {
  title: string;
  seoTitle: string;
  seoDescription: string;
  slug: string;
  excerpt: string;
  tags: string[];
  focusKeyword: string;
  canonicalUrl: string;
  cover: string;
  coverAlt: string;
  /** Names or slugs, lead author first. Matched to existing authors on import. */
  authors: string[];
  series: string;
  /** Null puts the post last in its series. */
  part: number | null;
};

const extensions = blogExtensions();
const schema = getSchema(extensions);
let manager: MarkdownManager | null = null;
const markdown = () => (manager ??= new MarkdownManager({ extensions }));

type Token = { type: string; raw: string; depth?: number; text?: string; href?: string; title?: string | null; tokens?: Token[]; items?: Token[] };

/** The parser drops links around images, and Markdown wraps them around the whole image, so the link travels at the end of the image's address. */
const linkMarker = "#studio-link-";
const escapeBrackets = (text: string) => text.replace(/[[\]]/g, "\\$&");

const youtubeLink = /^https?:\/\/(?:www\.|m\.)?(?:youtube\.com\/(?:watch\?[^\s]*v=|shorts\/|embed\/)|youtu\.be\/)[\w-]{11}[^\s]*$/i;
const alertMarker = /^\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\][ \t]*\n?/i;
const faqHeading = /^(faq|faqs|frequently asked questions)$/i;
const inlineTag = /<\/?[a-z][a-z0-9-]*(?:\s[^<>]*)?\/?>/gi;

function decodeEntities(text: string) {
  return text.replace(/&(amp|lt|gt|quot|#39|nbsp);/g, (_, name: string) => ({ amp: "&", lt: "<", gt: ">", quot: "\"", "#39": "'", nbsp: " " })[name] ?? "");
}

/** Plain text from an HTML block. A YouTube iframe becomes its watch link on its own line. */
function htmlBlockToMarkdown(html: string) {
  const video = html.match(/<iframe[^>]+src=["']([^"']*(?:youtube(?:-nocookie)?\.com\/embed\/|youtu\.be\/)[^"']+)["']/i)?.[1];
  if (video) {
    const id = video.match(/(?:embed\/|youtu\.be\/)([\w-]{11})/)?.[1];
    const start = video.match(/[?&]start=(\d+)/)?.[1];
    if (id) return `https://www.youtube.com/watch?v=${id}${start ? `&t=${start}` : ""}\n\n`;
  }
  const text = decodeEntities(html.replace(/<(script|style|iframe|object|embed|noscript)[\s\S]*?<\/\1\s*>/gi, "").replace(/<br\s*\/?>/gi, "\n").replace(/<[^>]+>/g, " "))
    .replace(/[ \t]+/g, " ").replace(/ *\n */g, "\n").trim();
  return text ? `${text}\n\n` : "";
}

/** `[![alt](image)](link)`: moves each link into its image's address, for liftImages to pick up. */
function markLinkedImages(token: Token): string {
  let raw = token.raw;
  for (const child of [...(token.tokens ?? []), ...(token.items ?? [])]) {
    let next = markLinkedImages(child);
    if (child.type === "link" && child.href) {
      const inside = (child.tokens ?? []).filter((part) => part.type !== "text" || part.raw.trim());
      const images = inside.filter((part) => part.type === "image" && part.href).map((image) => {
        const title = image.title ? ` "${image.title.replace(/"/g, "\\\"")}"` : "";
        return `![${escapeBrackets(image.text ?? "")}](<${image.href}${linkMarker}${encodeURIComponent(child.href!)}>${title})`;
      });
      const words = inside.filter((part) => part.type !== "image").map((part) => part.raw).join("");
      if (images.length) next = `${images.join(" ")}${words ? ` [${words.trim()}](<${child.href}>)` : ""}`;
    }
    if (next !== child.raw) raw = raw.replace(child.raw, () => next);
  }
  return raw;
}

/**
 * Fixes things in the Markdown before it is parsed: the first # becomes the title,
 * other heading levels fit H2–H4, task-list boxes go, and raw HTML blocks become text.
 */
function prepare(source: string, report: ImportReport, takeTitle: boolean) {
  const tokens = markdown().instance.lexer(source) as unknown as Token[];
  let title = "";
  let out = "";
  const notes: string[] = [];
  for (const token of tokens) {
    // Footnote definitions ("[^1]: text") are gathered into a Notes list at the end.
    const note = token.type === "paragraph" || token.type === "def" ? token.raw.match(/^\[\^([^\]\s]+)\]:\s*([\s\S]*)$/) : null;
    if (note) {
      notes.push(`${note[1]}. ${note[2].replace(/\s+/g, " ").trim()}`);
      continue;
    }
    if (token.type === "heading") {
      const text = (token.text ?? "").trim();
      if (token.depth === 1 && takeTitle && !title) {
        title = text.replace(/[*_`~]/g, "");
        continue;
      }
      const depth = Math.min(4, Math.max(2, token.depth ?? 2));
      out += `${"#".repeat(depth)} ${text}\n\n`;
    } else if (token.type === "list") {
      out += markLinkedImages(token).replace(/^(\s*(?:[-*+]|\d+[.)]))\s+\[[ xX]\](?=\s)/gm, "$1");
    } else if (token.type === "html") {
      report.htmlRemoved += 1;
      out += htmlBlockToMarkdown(token.raw);
    } else {
      out += markLinkedImages(token);
    }
  }
  if (notes.length) out += `\n\n## Notes\n\n${notes.map((line) => `- [${line.replace(/^([^.]+)\. /, "$1] ")}`).join("\n")}\n`;
  return { title, body: out };
}

function textOf(nodes: JSONContent[]) {
  return nodes.map((node) => nodeText(node)).join("\n").replace(/\s+\n/g, "\n").trim();
}

/** Cleans every text node: strips inline HTML outside code, joins soft line breaks, tidies footnote marks. */
function tidyText(doc: JSONContent, report: ImportReport) {
  walk(doc, (node) => {
    if (node.type === "codeBlock" || !node.content) return;
    node.content = node.content.flatMap((child) => {
      if (child.type !== "text" || child.marks?.some((mark) => mark.type === "code")) return [child];
      let text = child.text ?? "";
      if (inlineTag.test(text)) {
        report.htmlRemoved += 1;
        text = decodeEntities(text.replace(/<br\s*\/?>/gi, " ").replace(inlineTag, ""));
      }
      inlineTag.lastIndex = 0;
      text = text.replace(/\n/g, " ").replace(/\[\^([^\]\s]+)\]:?/g, "[$1]");
      return text ? [{ ...child, text }] : [];
    });
  });
}

/** `> [!NOTE]` style quotes become callouts. Callouts only hold paragraphs, so lists inside become paragraphs. */
function toCallout(node: JSONContent): JSONContent | null {
  const first = node.content?.[0];
  const firstText = first?.type === "paragraph" ? first.content?.[0] : undefined;
  const marker = firstText?.type === "text" ? firstText.text?.match(alertMarker) : null;
  if (!first || !firstText || !marker) return null;
  const tone = { NOTE: "note", IMPORTANT: "note", TIP: "tip", WARNING: "warning", CAUTION: "warning" }[marker[1].toUpperCase()] ?? "note";
  const rest = (firstText.text ?? "").slice(marker[0].length);
  const firstContent = rest.trim() ? [{ ...firstText, text: rest }, ...(first.content ?? []).slice(1)] : (first.content ?? []).slice(1);
  const blocks = [{ ...first, content: firstContent }, ...(node.content ?? []).slice(1)];
  const paragraphs = blocks.flatMap((block): JSONContent[] => {
    if (block.type === "paragraph") return block.content?.length ? [block] : [];
    const text = nodeText(block).trim();
    return text ? [{ type: "paragraph", content: [{ type: "text", text }] }] : [];
  });
  return { type: "callout", attrs: { tone }, content: paragraphs.length ? paragraphs : [{ type: "paragraph" }] };
}

/**
 * Images are blocks here, but Markdown allows them inside a line of text and inside links.
 * Splits such paragraphs around their images. A linked image keeps its link.
 */
function liftImages(nodes: JSONContent[] = []): JSONContent[] {
  const withLink = (image: JSONContent) => {
    const [src, link] = String(image.attrs?.src ?? "").split(linkMarker);
    const href = link ? decodeURIComponent(link) : "";
    return { ...image, attrs: { ...image.attrs, src, href: /^(https?:\/\/|mailto:|\/(?!\/))/i.test(href) ? href : null } };
  };
  return nodes.flatMap((node): JSONContent[] => {
    if (node.type === "image") return [withLink(node)];
    if (node.type !== "paragraph" || !node.content?.some((child) => child.type === "image")) {
      if (!node.content || node.type === "paragraph" || node.type === "heading") return [node];
      const content = liftImages(node.content);
      // A list item has to start with text.
      return [{ ...node, content: node.type === "listItem" && content[0]?.type === "image" ? [{ type: "paragraph" }, ...content] : content }];
    }
    const out: JSONContent[] = [];
    let text: JSONContent[] = [];
    const flush = () => {
      if (text.some((child) => child.type !== "text" || child.text?.trim())) out.push({ ...node, content: text });
      text = [];
    };
    for (const child of node.content) {
      if (child.type !== "image") {
        text.push(child);
        continue;
      }
      flush();
      out.push(withLink(child));
    }
    flush();
    return out;
  });
}

/** Two or three images on one line of the file, with nothing else, sit side by side. Images on separate lines don't. */
function toGalleries(doc: JSONContent) {
  doc.content = doc.content?.map((node) => {
    const images = node.type === "paragraph" ? node.content?.filter((child) => child.type === "image") ?? [] : [];
    const onOneLine = images.length > 1 && images.length <= galleryLimit
      && node.content!.every((child) => child.type === "image" || (child.type === "text" && /^[^\S\n]*$/.test(child.text ?? "")));
    return onOneLine ? { type: "gallery", content: images } : node;
  });
}

/** A paragraph that is only a YouTube link becomes a video embed, keeping a ?t= start time. */
function toYoutube(node: JSONContent): JSONContent | null {
  if (node.type !== "paragraph" || node.content?.length !== 1) return null;
  const only = node.content[0];
  const href = String(only.marks?.find((mark) => mark.type === "link")?.attrs?.href ?? only.text ?? "").trim();
  if (only.type !== "text" || !youtubeLink.test(href) || (only.text ?? "").trim() !== href) return null;
  const start = Number(href.match(/[?&](?:t|start)=(\d+)/)?.[1] ?? 0);
  return { type: "youtube", attrs: { src: href, start: start || 0 } };
}

/** A "## FAQ" section with "###" questions becomes an FAQ block under that heading. */
function collectFaq(content: JSONContent[], report: ImportReport) {
  const out: JSONContent[] = [];
  for (let i = 0; i < content.length; i += 1) {
    const node = content[i];
    out.push(node);
    if (node.type !== "heading" || node.attrs?.level !== 2 || !faqHeading.test(nodeText(node).trim())) continue;
    const items: { question: string; answer: string }[] = [];
    let j = i + 1;
    while (j < content.length && content[j].type === "heading" && content[j].attrs?.level === 3) {
      const question = nodeText(content[j]).trim();
      const answerNodes: JSONContent[] = [];
      j += 1;
      while (j < content.length && content[j].type !== "heading") answerNodes.push(content[j++]);
      items.push({ question, answer: textOf(answerNodes) });
    }
    if (items.length) {
      out.push({ type: "faq", attrs: { items } });
      i = j - 1;
      if (items.some((item) => !item.answer)) report.warnings.push("An FAQ question has no answer yet.");
    }
  }
  return out;
}

async function resolveImages(doc: JSONContent, resolve: ImageResolver, report: ImportReport) {
  const images: JSONContent[] = [];
  walk(doc, (node) => {
    if (node.type === "image") images.push(node);
  });
  for (const image of images) {
    const original = String(image.attrs?.src ?? "").trim();
    const alt = String(image.attrs?.alt ?? "").trim();
    const found = original ? await resolve(original).catch(() => null) : null;
    if (found) {
      image.attrs = { ...image.attrs, src: found.src, width: found.width, height: found.height, alt: alt || found.alt, missing: null };
    } else {
      report.missingImages.push(original || "(an image with no address)");
      image.attrs = { ...image.attrs, src: "", width: null, height: null, alt, missing: original || "image" };
    }
  }
}

/** Splits `---` front matter from the body. YAML only; nothing in it is ever run. */
export function splitFrontMatter(source: string) {
  const match = source.replace(/^﻿/, "").match(/^---[ \t]*\r?\n([\s\S]*?)\r?\n(?:---|\.\.\.)[ \t]*(?:\r?\n|$)/);
  if (!match) return { data: {} as Record<string, unknown>, body: source.replace(/^﻿/, "") };
  let data: unknown = {};
  try {
    data = YAML.parse(match[1], { maxAliasCount: 20, prettyErrors: false });
  } catch {
    throw new MarkdownError("The settings block at the top of the file (between the --- lines) isn’t valid YAML.");
  }
  return { data: data && typeof data === "object" && !Array.isArray(data) ? (data as Record<string, unknown>) : {}, body: source.slice(match[0].length) };
}

const str = (value: unknown, max: number) => (typeof value === "string" || typeof value === "number" ? String(value).trim().slice(0, max) : "");

function readFields(data: Record<string, unknown>): ImportedFields {
  const tags = Array.isArray(data.tags) ? data.tags : typeof data.tags === "string" ? data.tags.split(",") : [];
  const canonical = str(data.canonical ?? data.canonical_url, 300);
  const authorList = Array.isArray(data.authors) ? data.authors : typeof data.authors === "string" ? data.authors.split(",") : typeof data.author === "string" ? [data.author] : [];
  return {
    title: str(data.title, 200),
    seoTitle: str(data.seo_title ?? data.seoTitle, 120),
    seoDescription: str(data.description ?? data.meta_description ?? data.seo_description, 300),
    slug: str(data.slug, 100),
    excerpt: str(data.excerpt ?? data.summary, 400),
    tags: tags.map((tag) => str(tag, 40)).filter(Boolean).slice(0, 8),
    focusKeyword: str(data.focus_keyword ?? data.focusKeyword ?? data.keyword, 80),
    canonicalUrl: /^https:\/\//i.test(canonical) ? canonical : "",
    cover: str(data.cover ?? data.image ?? data.cover_image, 2000),
    coverAlt: str(data.cover_alt ?? data.coverAlt ?? data.image_alt, 300),
    authors: authorList.map((name) => str(name, 80)).filter(Boolean).slice(0, 5),
    series: str(data.series, 80),
    part: Number.isInteger(Number(data.part)) && Number(data.part) >= 1 && Number(data.part) <= 99 ? Number(data.part) : null,
  };
}

/** Markdown to editor content, with post fields from the front matter and a report of what changed. */
export async function markdownToPost(source: string, options: { resolveImage: ImageResolver; takeTitle?: boolean; readFrontMatter?: boolean }) {
  const report: ImportReport = { words: 0, imagesAdded: 0, imagesReused: 0, missingImages: [], htmlRemoved: 0, warnings: [] };
  const { data, body } = options.readFrontMatter === false ? { data: {}, body: source } : splitFrontMatter(source);
  const fields = readFields(data);
  const prepared = prepare(body, report, options.takeTitle !== false);
  if (!fields.title) fields.title = prepared.title;
  // The settings block named a different title: keep the file's first heading as a section.
  else if (prepared.title && prepared.title !== fields.title) prepared.body = `## ${prepared.title}\n\n${prepared.body}`;

  let doc: JSONContent;
  try {
    doc = markdown().parse(prepared.body) as JSONContent;
  } catch {
    throw new MarkdownError("This file couldn’t be read as Markdown.");
  }
  toGalleries(doc);
  tidyText(doc, report);
  const content = liftImages(doc.content).flatMap((node) => {
    if (node.type === "blockquote") return [toCallout(node) ?? node];
    if (node.type === "paragraph" && !node.content?.length) return [];
    return [toYoutube(node) ?? node];
  });
  doc = { type: "doc", content: collectFaq(content, report) };
  if (!doc.content?.length) doc.content = [{ type: "paragraph" }];
  await resolveImages(doc, options.resolveImage, report);

  try {
    PMNode.fromJSON(schema, doc).check();
  } catch (error) {
    console.warn("Markdown import produced invalid content:", error instanceof Error ? error.message : error);
    throw new MarkdownError("Part of this file couldn’t be converted. Try removing unusual formatting (such as nested tables) and import again.");
  }
  if (JSON.stringify(doc).length > 1_500_000) throw new MarkdownError("This file is too long for one post.");
  report.words = analyseContent(doc).words;
  return { fields, doc, report };
}

/* Export */

const absolute = (src: string) => (src.startsWith("/") ? `${siteUrl}${src}` : src);

/** Stands in for a gallery while the rest is written out, because the writer puts every image on its own line. */
const galleryMark = (index: number) => `STUDIOGALLERY${index}END`;

function galleryLine(gallery: JSONContent) {
  return (gallery.content ?? []).filter((image) => image.attrs?.src).map((image) => {
    const { src, alt, title, href } = image.attrs!;
    const picture = `![${escapeBrackets(String(alt ?? ""))}](${absolute(String(src))}${title ? ` "${String(title).replace(/"/g, "\\\"")}"` : ""})`;
    return href ? `[${picture}](<${absolute(String(href))}>)` : picture;
  }).join(" ");
}

/** Rewrites the blog's own blocks into plain Markdown building blocks before serialising. */
function toPlainBlocks(nodes: JSONContent[] = [], galleries: JSONContent[] = []): JSONContent[] {
  return nodes.flatMap((node): JSONContent[] => {
    switch (node.type) {
      case "gallery":
        return [{ type: "paragraph", content: [{ type: "text", text: galleryMark(galleries.push(node) - 1) }] }];
      case "callout": {
        const marker = { note: "NOTE", tip: "TIP", warning: "WARNING" }[String(node.attrs?.tone)] ?? "NOTE";
        return [{ type: "blockquote", content: [{ type: "paragraph", content: [{ type: "text", text: `[!${marker}]` }] }, ...(node.content ?? [])] }];
      }
      case "ctaButton":
        return [{ type: "paragraph", content: [{ type: "text", text: String(node.attrs?.label ?? "Link"), marks: [{ type: "bold" }, { type: "link", attrs: { href: absolute(String(node.attrs?.href ?? "")) } }] }] }];
      case "faq":
        return ((node.attrs?.items ?? []) as { question: string; answer: string }[]).flatMap((item) => [
          { type: "heading", attrs: { level: 3 }, content: item.question ? [{ type: "text", text: item.question }] : [] },
          ...(item.answer ? [{ type: "paragraph", content: [{ type: "text", text: item.answer }] }] : []),
        ]);
      case "youtube": {
        const id = String(node.attrs?.src ?? "").match(/(?:embed\/|v=|youtu\.be\/|shorts\/)([\w-]{11})/)?.[1];
        const start = Number(node.attrs?.start) || 0;
        const url = id ? `https://www.youtube.com/watch?v=${id}${start ? `&t=${start}` : ""}` : String(node.attrs?.src ?? "");
        return url ? [{ type: "paragraph", content: [{ type: "text", text: url, marks: [{ type: "link", attrs: { href: url } }] }] }] : [];
      }
      case "image":
        return node.attrs?.src ? [{ ...node, attrs: { ...node.attrs, src: absolute(String(node.attrs.src)) + (node.attrs.href ? linkMarker + encodeURIComponent(absolute(String(node.attrs.href))).replace(/[()]/g, (bracket) => (bracket === "(" ? "%28" : "%29")) : "") } }] : [];
      default:
        return [node.content ? { ...node, content: toPlainBlocks(node.content, galleries) } : node];
    }
  });
}

export function postToMarkdown(post: {
  title: string; slug: string; excerpt: string; seoTitle: string; seoDescription: string; focusKeyword: string;
  canonicalUrl: string; tags: string[]; coverUrl: string | null; coverAlt: string; contentJson: JSONContent; authors?: string[]; seriesName?: string; seriesPart?: number | null;
}) {
  const front: Record<string, unknown> = { title: post.title, slug: post.slug };
  if (post.authors?.length) front.authors = post.authors;
  if (post.seoTitle) front.seo_title = post.seoTitle;
  if (post.seoDescription) front.description = post.seoDescription;
  if (post.excerpt) front.excerpt = post.excerpt;
  if (post.tags.length) front.tags = post.tags;
  if (post.focusKeyword) front.focus_keyword = post.focusKeyword;
  if (post.seriesName) {
    front.series = post.seriesName;
    if (post.seriesPart) front.part = post.seriesPart;
  }
  if (post.canonicalUrl) front.canonical = post.canonicalUrl;
  if (post.coverUrl) {
    front.cover = absolute(post.coverUrl);
    if (post.coverAlt) front.cover_alt = post.coverAlt;
  }
  const galleries: JSONContent[] = [];
  const body = markdown().serialize({ type: "doc", content: toPlainBlocks(post.contentJson.content, galleries) })
    .replace(new RegExp(`!\\[(.*?)\\]\\((\\S+?)${linkMarker}(\\S+?)((?: ".*")?\\))[ \\t]*$`, "gm"), (_all, alt: string, src: string, href: string, end: string) => `[![${escapeBrackets(alt)}](${src}${end}](<${decodeURIComponent(href)}>)`)
    // Keep callout markers and bare video links readable, so the file imports back the same way.
    .replace(/^> \\\[!(NOTE|TIP|WARNING)\\\]\n>\n> /gm, "> [!$1]\n> ")
    .replace(/\[(https?:\/\/[^\]\s]+)\]\((https?:\/\/[^)\s]+)\)/g, (all, text: string, href: string) => (text.replace(/&amp;/g, "&") === href ? href : all))
    .replace(/STUDIOGALLERY(\d+)END/g, (all, index: string) => (galleries[Number(index)] ? galleryLine(galleries[Number(index)]) : all))
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  return `---\n${YAML.stringify(front).trim()}\n---\n\n# ${post.title}\n\n${body}\n`;
}
