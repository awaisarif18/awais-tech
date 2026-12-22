import type { Node as PMNode } from "@tiptap/pm/model";
import { siteUrl } from "../../../content/seo";
import type { LinkTarget } from "./link-input";

/** `place` is where the phrase is in the document. Null when the page fits the topic but no phrase was found. */
export type LinkHint = { target: LinkTarget; place: { from: number; to: number; text: string } | null };

const letter = "[\\p{L}\\p{N}]";
/** Words that say little about a page's topic on their own. */
const common = new Set("a an and are as at by can do does for from guide how i in into is it my not of on or own that the this to tool tools use using vs what when why with you your ai build built data".split(" "));

const pathOf = (href: string) => href.trim().replace(siteUrl, "").replace(/[?#].*$/, "").replace(/(.)\/+$/, "$1");

/** Whole words in any case, with hyphens and spaces treated alike and an optional plural "s". */
function phrase(term: string) {
  const words = term.trim().split(/[\s-]+/).filter(Boolean).map((word) => word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  return words.length ? new RegExp(`(?<!${letter})${words.join("[\\s-]+")}s?(?!${letter})`, "iu") : null;
}

const topicWords = (text: string) => new Set(text.toLowerCase().split(/[^\p{L}\p{N}]+/u).map((word) => word.replace(/s$/, "")).filter((word) => word.length > 2 && !common.has(word)));

/**
 * Your own pages this post could link to and doesn't yet. A page qualifies when one of its phrases is in
 * the text, or when it shares a word with the focus keyword. Pages closest to the keyword come first.
 */
export function findLinkHints(doc: PMNode, targets: LinkTarget[], focusKeyword: string, linked: string[], limit = 5): LinkHint[] {
  // One character per position, so an index in the text is also a place in the document. Linked text and code can't match.
  const paragraphs: { at: number; text: string }[] = [];
  doc.descendants((node, pos) => {
    if (!node.isTextblock) return;
    if (node.type.name === "paragraph") {
      let text = "";
      node.forEach((child) => {
        const usable = child.isText && !child.marks.some((mark) => mark.type.name === "link" || mark.type.name === "code");
        text += usable ? child.text : "\0".repeat(child.nodeSize);
      });
      paragraphs.push({ at: pos + 1, text });
    }
    return false;
  });

  const done = new Set(linked.map(pathOf));
  const keyword = topicWords(focusKeyword);
  const hints: (LinkHint & { score: number })[] = [];
  for (const target of targets) {
    if (!target.terms?.length || done.has(pathOf(target.href))) continue;
    let place: LinkHint["place"] = null;
    for (const term of target.terms) {
      const pattern = phrase(term);
      for (const { at, text } of pattern ? paragraphs : []) {
        const match = text.match(pattern!);
        if (match) {
          place = { from: at + match.index!, to: at + match.index! + match[0].length, text: match[0] };
          break;
        }
      }
      if (place) break;
    }
    const own = topicWords(`${target.label} ${target.terms.join(" ")}`);
    const shared = [...keyword].filter((word) => own.has(word)).length;
    if (place || shared) hints.push({ target, place, score: shared * 2 + (place ? 3 : 0) });
  }
  return hints.sort((a, b) => b.score - a.score).slice(0, limit).map(({ target, place }) => ({ target, place }));
}
