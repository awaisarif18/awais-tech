import type { JSONContent } from "@tiptap/core";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import "@fontsource/barlow-semi-condensed/latin-600.css";
import "@fontsource-variable/atkinson-hyperlegible-next/wght.css";
import "../../../../blog/blog.css";
import { PostArticle } from "../../../../blog/post-article";
import { articleAuthor, loadAuthors } from "../../../../lib/blog/authors";
import { slugify } from "../../../../lib/blog/content";
import { highlightCodeBlocks } from "../../../../lib/blog/highlight";
import { continueReadingCard, getPostForEditor, getSeries, PostError } from "../../../../lib/blog/posts";
import { getMedia, mediaUrl } from "../../../../lib/studio/media";
import { requireStudioUser } from "../../../../lib/studio/session";

export const metadata: Metadata = { title: "Preview" };

export default async function PreviewPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireStudioUser();
  const { id } = await params;
  let post;
  try {
    post = getPostForEditor(user, id);
  } catch (error) {
    if (error instanceof PostError) notFound();
    throw error;
  }
  const series = getSeries(post);
  const cover = post.coverMediaId ? getMedia(post.coverMediaId) : null;

  return (
    <>
      <p className="preview-banner">Preview · {post.status === "published" ? "this is the saved version" : "not published"} · close this tab to keep editing</p>
      <PostArticle
        post={{
          title: post.title,
          excerpt: post.excerpt,
          contentJson: post.contentJson as JSONContent,
          authors: loadAuthors().credited(post.authorIds).map(articleAuthor),
          code: await highlightCodeBlocks(post.contentJson as JSONContent),
          next: continueReadingCard({ id: post.id, nextPostId: post.nextPostId, tagSlugs: post.tags.map((name) => slugify(name, 40)), series }, (fileName) => mediaUrl({ fileName })),
          series,
          publishedAt: post.publishedAt,
          updatedAt: post.updatedAt,
          cover: cover ? { url: mediaUrl(cover), alt: cover.alt, width: cover.width, height: cover.height } : null,
          tags: post.tags.map((name) => ({ slug: name.toLowerCase().replace(/[^a-z0-9]+/g, "-"), name })),
        }}
      />
    </>
  );
}
