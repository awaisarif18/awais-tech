import type { JSONContent } from "@tiptap/core";
import type { Metadata } from "next";
import { notFound, permanentRedirect, redirect } from "next/navigation";
import { connection } from "next/server";
import { cache } from "react";
import "@fontsource/barlow-semi-condensed/latin-600.css";
import "@fontsource-variable/atkinson-hyperlegible-next/wght.css";
import "../blog.css";
import { JsonLd } from "../../components/json-ld";
import { personId, siteName, siteUrl } from "../../content/seo";
import { articleAuthor, authorPath, authorSchema, loadAuthors } from "../../lib/blog/authors";
import { highlightCodeBlocks } from "../../lib/blog/highlight";
import { continueReadingCard, findRedirect, getPublishedPost, getRelatedPosts, getSeries } from "../../lib/blog/posts";
import { newsletterEnabled } from "../../lib/newsletter";
import { mediaUrl } from "../../lib/studio/media";
import { PostArticle } from "../post-article";
import { ViewCounter } from "../view-counter";

type Props = { params: Promise<{ slug: string }> };

const loadPost = cache(async (slug: string) => {
  await connection();
  const post = getPublishedPost(slug);
  return post ? { ...post, authors: loadAuthors().credited(post.authorIds) } : null;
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
    authors: post.authors.map((author) => ({ name: author.name, url: `${siteUrl}${authorPath(author)}` })),
    openGraph: {
      type: "article",
      title,
      description,
      url: path,
      siteName,
      publishedTime: post.publishedAt?.toISOString(),
      modifiedTime: post.updatedAt.toISOString(),
      authors: post.authors.map((author) => author.name),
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
    if (moved?.permanent) permanentRedirect(`/blog/${moved.slug}`);
    if (moved) redirect(`/blog/${moved.slug}`);
    notFound();
  }

  const url = `${siteUrl}/blog/${post.slug}`;
  const series = getSeries(post);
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
        author: post.authors.length === 1 ? authorSchema(post.authors[0]) : post.authors.map(authorSchema),
        ...(series && { position: series.position, isPartOf: { "@type": "CreativeWorkSeries", name: series.name } }),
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

  const tagSlugs = post.tags.map((tag) => tag.slug);
  const next = continueReadingCard({ id: post.id, nextPostId: post.nextPostId, tagSlugs, series }, (fileName) => mediaUrl({ fileName }));
  const related = getRelatedPosts({ id: post.id, tagSlugs }, [...(next ? [next.id] : []), ...(series?.parts.map((part) => part.id) ?? [])])
    .map((item) => ({ href: `/blog/${item.slug}`, title: item.title, date: item.publishedAt ?? new Date() }));

  return (
    <>
      <JsonLd data={schema} />
      <ViewCounter key={post.slug} slug={post.slug} />
      <PostArticle
        post={{
          ...post,
          contentJson: post.contentJson as JSONContent,
          authors: post.authors.map(articleAuthor),
          code: await highlightCodeBlocks(post.contentJson as JSONContent),
          related,
          shareUrl: url,
          newsletterSource: newsletterEnabled() ? `/blog/${post.slug}` : null,
          next,
          series,
          cover: post.cover ? { url: mediaUrl(post.cover), alt: post.cover.alt, width: post.cover.width, height: post.cover.height } : null,
        }}
      />
    </>
  );
}
