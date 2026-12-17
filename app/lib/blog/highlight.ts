import "server-only";
import type { JSONContent } from "@tiptap/core";
import { bundledLanguages, codeToHtml } from "shiki";
import { walk } from "./content";

const aliases: Record<string, string> = { js: "javascript", ts: "typescript", py: "python", sh: "bash", shell: "bash", yml: "yaml", md: "markdown", html: "html" };

/** Highlighted HTML for each code block in the post, in document order. Unknown languages stay plain. */
export async function highlightCodeBlocks(doc: JSONContent) {
  const blocks: { code: string; language: string }[] = [];
  walk(doc, (node) => {
    if (node.type === "codeBlock") {
      const code = (node.content ?? []).map((child) => child.text ?? "").join("");
      const raw = String(node.attrs?.language ?? "").toLowerCase();
      blocks.push({ code, language: aliases[raw] ?? raw });
    }
  });
  return Promise.all(blocks.map(async ({ code, language }) => {
    const lang = language in bundledLanguages ? language : "text";
    try {
      return { html: await codeToHtml(code, { lang, theme: "github-dark" }), language: lang === "text" ? "" : language };
    } catch {
      return { html: await codeToHtml(code, { lang: "text", theme: "github-dark" }), language: "" };
    }
  }));
}
