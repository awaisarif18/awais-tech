import type { Metadata } from "next";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { cache } from "react";
import "@fontsource/barlow-semi-condensed/latin-600.css";
import "@fontsource-variable/atkinson-hyperlegible-next/wght.css";
import "../../blog.css";
import { Footer } from "../../../components/site";
import { JsonLd } from "../../../components/json-ld";
import { homeImage, siteName, siteUrl } from "../../../content/seo";
import { loadAuthors } from "../../../lib/blog/authors";
import { minPostsForIndexedTag, pageOf, pagePath, tagPath } from "../../../lib/blog/list-pages";
import { listPublishedPosts, listTagsInUse } from "../../../lib/blog/posts";
import { Pagination, PostCard, postEntry, TagNav } from "../../post-list";
import { ReadingToggle } from "../../reading-mode";

type Props = { params: Promise<{ tag: string }>; searchParams: Promise<{ page?: string | string[] }> };

/** A tag page exists only while a live post uses the tag. */
const loadTag = cache(async (slug: string) => {
  await connection();
  const tags = listTagsInUse();
  const tag = tags.find((item) => item.slug === slug);
  return tag ? { tags, tag, posts: listPublishedPosts({ tag: slug }) } : null;
});

const describe = (name: string, titles: string[]) => {
  const text = `Posts about ${name}: ${titles.slice(0, 3).join("; ")}.`;
  return text.length > 160 ? `${text.slice(0, 159).replace(/\s+\S*$/, "")}…` : text;
};

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const found = await loadTag((await params).tag);
  const list = found && pageOf(found.posts, (await searchParams).page);
  if (!list) return { title: "Tag not found", robots: { index: false } };
  const { tag } = found;
  const title = `Posts About ${tag.name}${list.page > 1 ? ` (page ${list.page})` : ""}`;
  const description = describe(tag.name, list.items.map((post) => post.title));
  const url = pagePath(tagPath(tag.slug), list.page);
  return {
    title,
    description,
    alternates: { canonical: url },
    robots: tag.indexable < minPostsForIndexedTag ? { index: false, follow: true } : undefined,
    openGraph: { type: "website", title, description, url, siteName, images: [{ url: homeImage, alt: "Awais Arif looking out over mountains at sunset" }] },
    twitter: { card: "summary_large_image" },
  };
}

export default async function TagPage({ params, searchParams }: Props) {
  const found = await loadTag((await params).tag);
  const list = found && pageOf(found.posts, (await searchParams).page);
  if (!list) notFound();
  const { tags, tag, posts } = found;
  const authors = loadAuthors();
  const entries = list.items.map((post) => postEntry(post, authors));
  const base = tagPath(tag.slug);

  const schema = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    "@id": `${siteUrl}${base}#page`,
    url: `${siteUrl}${pagePath(base, list.page)}`,
    name: `Posts About ${tag.name}`,
    isPartOf: { "@id": `${siteUrl}/blog#blog` },
    hasPart: entries.map((entry) => ({ "@type": "BlogPosting", headline: entry.title, url: `${siteUrl}${entry.href}`, datePublished: entry.date.toISOString() })),
  };

  return (
    <>
      <JsonLd data={schema} />
      <main className="case-shell" id="main">
        <div className="case-topbar">
          <Link href="/blog"><ArrowLeft size={17} aria-hidden="true" /> Blog</Link>
          <ReadingToggle />
        </div>
        <header className="case-header">
          <h1>Posts About {tag.name}</h1>
          <p>{posts.length} {posts.length === 1 ? "post" : "posts"}, newest first.</p>
          <TagNav tags={tags} active={tag.slug} />
        </header>
        <div className="blog-list">
          {entries.map((entry) => <PostCard key={entry.href} entry={entry} />)}
          <Pagination base={base} page={list.page} pages={list.pages} />
        </div>
      </main>
      <Footer />
    </>
  );
}
