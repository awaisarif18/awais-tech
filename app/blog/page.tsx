import type { Metadata } from "next";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { connection } from "next/server";
import { cache } from "react";
import "@fontsource/barlow-semi-condensed/latin-600.css";
import "@fontsource-variable/atkinson-hyperlegible-next/wght.css";
import "./blog.css";
import { Footer } from "../components/site";
import { JsonLd } from "../components/json-ld";
import { staticArticles } from "../content/post-pages";
import { homeImage, personId, siteName, siteUrl } from "../content/seo";
import { loadAuthors } from "../lib/blog/authors";
import { pageOf, pagePath, tagPath } from "../lib/blog/list-pages";
import { listPublishedPosts, listTagsInUse } from "../lib/blog/posts";
import { Pagination, PostCard, postEntry, SearchForm, TagNav, type ListEntry } from "./post-list";
import { ReadingToggle } from "./reading-mode";

type Props = { searchParams: Promise<{ page?: string | string[]; tag?: string | string[] }> };

const title = "Blog: AI Tools, Automation and RAG in Practice";
const description = "Practical write-ups on building AI tools, RAG chatbots and automations that teams can rely on, with real results and the limits I found.";

/** The chosen post (or the newest one) goes on top of page 1. The rest are listed 12 to a page. */
const loadList = cache(async () => {
  await connection();
  const authors = loadAuthors();
  const posts = listPublishedPosts();
  const chosen = posts.find((post) => post.featured);
  const entries: ListEntry[] = [
    ...posts.map((post) => postEntry(post, authors)),
    ...staticArticles.map((article) => ({ href: article.slug, title: article.title, excerpt: article.excerpt, author: authors.owner.name, date: article.publishedAt, minutes: article.minutes, cover: null })),
  ].sort((a, b) => b.date.getTime() - a.date.getTime());
  const top = entries.find((entry) => entry.href === `/blog/${chosen?.slug}`) ?? entries[0];
  return { top, label: chosen ? "Featured" : "Latest", rest: entries.filter((entry) => entry !== top) };
});

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const { page: param } = await searchParams;
  const list = pageOf((await loadList()).rest, param);
  if (!list) return { title: "Page not found", robots: { index: false } };
  const suffix = list.page > 1 ? ` (page ${list.page})` : "";
  const url = pagePath("/blog", list.page);
  return {
    title: `${title}${suffix}`,
    description,
    alternates: { canonical: url, types: { "application/rss+xml": "/blog/rss.xml" } },
    openGraph: { type: "website", title: `${title}${suffix}`, description, url, siteName, images: [{ url: homeImage, alt: "Awais Arif looking out over mountains at sunset" }] },
    twitter: { card: "summary_large_image" },
  };
}

export default async function BlogPage({ searchParams }: Props) {
  const { page: param, tag } = await searchParams;
  await connection();
  const tags = listTagsInUse();
  // Tags used to be filters at this address.
  const oldTag = tags.find((item) => item.slug === tag);
  if (oldTag) permanentRedirect(tagPath(oldTag.slug));

  const { top, label, rest } = await loadList();
  const list = pageOf(rest, param);
  if (!list) notFound();
  const { page, pages } = list;
  const shown = page === 1 ? [top, ...list.items] : list.items;

  const schema = {
    "@context": "https://schema.org",
    "@type": "Blog",
    "@id": `${siteUrl}/blog#blog`,
    url: `${siteUrl}/blog`,
    name: `${siteName} Blog`,
    description,
    author: { "@id": personId },
    blogPost: shown.map((entry) => ({ "@type": "BlogPosting", headline: entry.title, url: `${siteUrl}${entry.href}`, datePublished: entry.date.toISOString() })),
  };

  return (
    <>
      <JsonLd data={schema} />
      <main className="case-shell" id="main">
        <div className="case-topbar">
          <Link href="/"><ArrowLeft size={17} aria-hidden="true" /> Home</Link>
          <div className="blog-tools"><a href="/blog/rss.xml">RSS</a><ReadingToggle /></div>
        </div>
        <header className="case-header">
          <h1>Blog</h1>
          <p>Notes from building AI tools and automations for real teams: what worked, what I measured and where things broke.</p>
          <SearchForm />
          <TagNav tags={tags} />
        </header>
        <div className="blog-list">
          {shown.map((entry) => <PostCard key={entry.href} entry={entry} label={entry === top ? label : undefined} />)}
          <Pagination base="/blog" page={page} pages={pages} />
        </div>
      </main>
      <Footer />
    </>
  );
}
