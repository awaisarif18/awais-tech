import type { JSONContent } from "@tiptap/core";
import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { connection } from "next/server";
import { cache } from "react";
import "@fontsource/barlow-semi-condensed/latin-600.css";
import "@fontsource-variable/atkinson-hyperlegible-next/wght.css";
import "../blog.css";
import { JsonLd } from "../../components/json-ld";
import { personId, siteName, siteUrl } from "../../content/seo";
import { articleAuthor, authorSchema, loadAuthors } from "../../lib/blog/authors";
import { continueReadingCard, findRedirect, getPublishedPost } from "../../lib/blog/posts";
import { mediaUrl } from "../../lib/studio/media";
import { PostArticle } from "../post-article";

type Props = { params: Promise<{ slug: string }> };

const loadPost = cache(async (slug: string) => {
  await connection();
  const post = getPublishedPost(slug);
  return post ? { ...post, author: loadAuthors().resolve(post.bylineId) } : null;
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = await loadPost(slug);
  if (!post) return { title: "Post not found", robots: { index: false } };

  const path = `/blog/${post.slug}`;
  const title = post.seoTitle || post.title;
  const description = post.seoDescription || post.excerpt;
  const image = post.cover
    ? { url: mediaUrl(post.cover), width: post.cover.width, height: post.cover.height, alt: post.cover.alt }
    : { url: `/og/blog/${post.slug}`, width: 1200, height: 630, alt: post.title };

  return {
    title,
    description,
    alternates: { canonical: post.canonicalUrl || path, types: { "application/rss+xml": "/blog/rss.xml" } },
    robots: post.noindex ? { index: false, follow: true } : undefined,
    authors: [{ name: post.author.name, url: `${siteUrl}/blog/authors/${post.author.slug}` }],
    openGraph: {
      type: "article",
      title,
      description,
      url: path,
      siteName,
      publishedTime: post.publishedAt?.toISOString(),
      modifiedTime: post.updatedAt.toISOString(),
      authors: [post.author.name],
      tags: post.tags.map((tag) => tag.name),
      images: [image],
    },
    twitter: { card: "summary_large_image", title, description, images: [image.url] },
  };
}

export default async function BlogPostPage({ params }: Props) {
  const { slug } = await params;
  const post = await loadPost(slug);
  if (!post) {
    const moved = findRedirect(slug);
    if (moved) permanentRedirect(`/blog/${moved}`);
    notFound();
  }

  const url = `${siteUrl}/blog/${post.slug}`;
  const image = post.cover ? `${siteUrl}${mediaUrl(post.cover)}` : `${siteUrl}/og/blog/${post.slug}`;
  const schema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BlogPosting",
        "@id": `${url}#article`,
        url,
        mainEntityOfPage: url,
        headline: post.title,
        description: post.seoDescription || post.excerpt,
        image,
        datePublished: post.publishedAt?.toISOString(),
        dateModified: post.updatedAt.toISOString(),
        keywords: post.tags.map((tag) => tag.name).join(", ") || undefined,
        wordCount: post.contentText.split(/\s+/).filter(Boolean).length,
        author: authorSchema(post.author),
        publisher: { "@type": "Person", "@id": personId, name: siteName },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: `${siteUrl}/` },
          { "@type": "ListItem", position: 2, name: "Blog", item: `${siteUrl}/blog` },
          { "@type": "ListItem", position: 3, name: post.title, item: url },
        ],
      },
    ],
  };

  return (
    <>
      <JsonLd data={schema} />
      <PostArticle
        post={{
          ...post,
          contentJson: post.contentJson as JSONContent,
          author: articleAuthor(post.author),
          next: continueReadingCard({ id: post.id, nextPostId: post.nextPostId, tagSlugs: post.tags.map((tag) => tag.slug) }, (fileName) => mediaUrl({ fileName })),
          cover: post.cover ? { url: mediaUrl(post.cover), alt: post.cover.alt, width: post.cover.width, height: post.cover.height } : null,
        }}
      />
    </>
  );
}
