import type { JSONContent } from "@tiptap/core";
import { loadAuthors } from "../../../../lib/blog/authors";
import { postToMarkdown } from "../../../../lib/blog/markdown";
import { getPostForEditor, PostError } from "../../../../lib/blog/posts";
import { getMedia, mediaUrl } from "../../../../lib/studio/media";
import { getStudioUser, needsTwoFactor } from "../../../../lib/studio/session";

/** "Download as Markdown": the post as the editor sees it (pending edits included), with its settings on top. */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getStudioUser();
  if (!user || needsTwoFactor(user)) return new Response("Sign in first.", { status: 401 });
  const { id } = await params;
  let post;
  try {
    post = getPostForEditor(user, id);
  } catch (error) {
    if (error instanceof PostError) return new Response("Not found", { status: 404 });
    throw error;
  }
  const cover = post.coverMediaId ? getMedia(post.coverMediaId) : null;
  const text = postToMarkdown({
    title: post.title || "Untitled post",
    slug: post.slug,
    excerpt: post.excerpt,
    seoTitle: post.seoTitle,
    seoDescription: post.seoDescription,
    focusKeyword: post.focusKeyword,
    canonicalUrl: post.canonicalUrl,
    tags: post.tags,
    coverUrl: cover ? mediaUrl(cover) : null,
    coverAlt: cover?.alt ?? "",
    contentJson: post.contentJson as JSONContent,
    seriesName: post.seriesName,
    seriesPart: post.seriesPart,
    authors: loadAuthors().credited(post.authorIds).map((author) => author.name),
  });
  return new Response(text, {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Content-Disposition": `attachment; filename="${post.slug || "post"}.md"`,
      "Cache-Control": "private, no-store",
    },
  });
}
