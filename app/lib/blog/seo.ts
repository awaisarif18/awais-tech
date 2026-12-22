import type { JSONContent } from "@tiptap/core";
import { analyseContent, slugify, type ContentStats } from "./content";

/** SEO checks shared by the editor panel and the server's publish validation. */

export const siteHost = "awaisarif.tech";
export const titleSuffix = " | Awais Arif";
export const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export type SeoInput = {
  title: string;
  seoTitle: string;
  seoDescription: string;
  slug: string;
  focusKeyword: string;
  canonicalUrl: string;
  coverMediaId: string | null;
  /** Alt text of the cover image, when one is set. */
  coverAlt?: string;
  contentJson: JSONContent;
};

export type CheckStatus = "pass" | "warn" | "fail";
export type SeoCheck = { id: string; label: string; status: CheckStatus; blocking: boolean; detail?: string };

export function effectiveTitle(input: Pick<SeoInput, "title" | "seoTitle">) {
  return (input.seoTitle || input.title).trim();
}

function includesPhrase(haystack: string, phrase: string) {
  const normal = (value: string) => value.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  return phrase.trim() !== "" && ` ${normal(haystack)} `.includes(` ${normal(phrase)} `);
}

export function isInternalLink(href: string) {
  if (href.startsWith("/") && !href.startsWith("//")) return true;
  try {
    return new URL(href).hostname.replace(/^www\./, "") === siteHost;
  } catch {
    return false;
  }
}

export function runSeoChecks(input: SeoInput, stats: ContentStats = analyseContent(input.contentJson)): SeoCheck[] {
  const checks: SeoCheck[] = [];
  const add = (id: string, label: string, status: CheckStatus, blocking = false, detail?: string) =>
    checks.push({ id, label, status, blocking: blocking && status === "fail", detail });

  const title = effectiveTitle(input);
  const fullTitleLength = title.length + titleSuffix.length;
  add("title", "Post has a title", input.title.trim() ? "pass" : "fail", true);
  add("title-length", `Search title is ${fullTitleLength} characters`, fullTitleLength <= 60 ? "pass" : fullTitleLength <= 70 ? "warn" : "fail", false,
    "Google shows about 60 characters, including “ | Awais Arif”.");

  const description = input.seoDescription.trim();
  add("description", description ? `Meta description is ${description.length} characters` : "Meta description is missing",
    !description ? "fail" : description.length > 155 || description.length < 70 ? "warn" : "pass", true,
    "Aim for 70 to 155 characters that say what the reader gets.");

  add("slug", "URL slug is valid", slugPattern.test(input.slug) && input.slug.length <= 75 ? "pass" : "fail", true,
    "Lowercase letters, numbers and single hyphens, 75 characters at most.");

  if (input.canonicalUrl.trim()) {
    let valid = false;
    try { valid = new URL(input.canonicalUrl).protocol === "https:"; } catch { /* invalid */ }
    add("canonical", "Canonical URL is a valid https address", valid ? "pass" : "fail", true);
  }

  const notes = stats.text.match(/\[\[[^\]\n]+\]\]/g)?.length ?? 0;
  if (notes) add("template-notes", `${notes} template ${notes > 1 ? "notes" : "note"} left in the text`, "fail", true, "Replace or delete everything in [[double brackets]].");

  const missingFiles = stats.images.filter((image) => !image.src).length;
  if (missingFiles) add("missing-images", `${missingFiles} image${missingFiles > 1 ? "s" : ""} still missing`, "fail", true, "Replace each “Missing image” box from the media library, or remove it.");

  const missingAlt = stats.images.filter((image) => image.src && !image.alt).length;
  add("alt", missingAlt ? `${missingAlt} image${missingAlt > 1 ? "s" : ""} missing alt text` : "Every image has alt text", missingAlt ? "fail" : "pass", true);

  const soft = stats.images.filter((image) => image.size && image.width && image.width < (image.size === "full" ? 1600 : 1020)).length;
  if (soft) add("soft-images", `${soft} image${soft > 1 ? "s are" : " is"} too small for the chosen width`, "warn", false, "It will look blurry on a large screen. Use Normal width, or a file at least 1020 px (Wide) or 1600 px (Full) across.");

  const brokenCtas = stats.ctas.filter((cta) => !cta.label.trim() || !cta.href.trim()).length;
  if (stats.ctas.length) add("cta", brokenCtas ? "A button is missing its label or link" : "Buttons have labels and links", brokenCtas ? "fail" : "pass", true);

  const emptyFaqs = stats.faqs.filter((faq) => !faq.question.trim() || !faq.answer.trim()).length;
  if (stats.faqs.length) add("faq", emptyFaqs ? "An FAQ item is empty" : "FAQ items are complete", emptyFaqs ? "warn" : "pass");

  add("cover", "Cover image is set", input.coverMediaId ? "pass" : "warn", false, "Used on the blog list and when the post is shared.");
  if (input.coverMediaId) add("cover-alt", input.coverAlt?.trim() ? "Cover image has alt text" : "Cover image is missing alt text", input.coverAlt?.trim() ? "pass" : "fail", true);
  add("length", `${stats.words} words`, stats.words >= 600 ? "pass" : stats.words >= 300 ? "warn" : "fail", false,
    "Posts under 300 words rarely rank. 600 or more is better for a guide.");

  const levels = stats.headings.map((heading) => heading.level);
  const skipped = levels.some((level, index) => level > (index === 0 ? 2 : levels[index - 1] + 1));
  add("h2", "Post has section headings (H2)", levels.includes(2) ? "pass" : "warn");
  add("heading-order", skipped ? "A heading level is skipped" : "Heading levels are in order", skipped ? "warn" : "pass", false,
    "Go from H2 to H3 to H4 without jumping a level.");

  const internal = stats.links.filter(isInternalLink).length;
  add("internal-links", internal ? `${internal} internal link${internal > 1 ? "s" : ""}` : "No links to your other pages", internal ? "pass" : "warn", false,
    "Link to a related service page or case study.");

  const keyword = input.focusKeyword.trim();
  if (!keyword) {
    add("keyword", "Focus keyword is not set", "warn", false, "Pick the phrase you want this post to rank for.");
  } else {
    add("kw-title", "Focus keyword in the search title", includesPhrase(title, keyword) ? "pass" : "warn");
    add("kw-slug", "Focus keyword in the URL", input.slug.includes(slugify(keyword)) ? "pass" : "warn");
    add("kw-description", "Focus keyword in the meta description", includesPhrase(description, keyword) ? "pass" : "warn");
    add("kw-intro", "Focus keyword in the first paragraph", includesPhrase(stats.firstParagraph, keyword) ? "pass" : "warn");
    add("kw-heading", "Focus keyword in a subheading", stats.headings.some((heading) => includesPhrase(heading.text, keyword)) ? "pass" : "warn");
  }

  return checks;
}

export function blockingProblems(checks: SeoCheck[]) {
  return checks.filter((check) => check.blocking);
}
