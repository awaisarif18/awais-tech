import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { connection } from "next/server";
import { cache } from "react";
import "./blog.css";
import { JsonLd } from "../components/json-ld";
import { NewsletterForm } from "../components/newsletter-form";
import night from "../components/night/night.module.css";
import { SunriseEnd } from "../components/night/sunrise-end";
import { Footer } from "../components/site";
import { staticArticles } from "../content/post-pages";
import { homeImage, personId, siteName, siteUrl } from "../content/seo";
import { loadAuthors } from "../lib/blog/authors";
import { pageOf, pagePath, tagPath } from "../lib/blog/list-pages";
import { listPublishedPosts, listTagsInUse } from "../lib/blog/posts";
import { newsletterEnabled } from "../lib/newsletter";
import { Camp } from "./camp";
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
  return { top, label: chosen ? "Featured" : "Latest", rest: entries.filter((entry) => entry !== top), newest: entries.slice(0, 3) };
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

  const { top, label, rest, newest } = await loadList();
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

  const intro = (
    <>
      <h1>Blog</h1>
      <p className={night.lede}>Notes from building AI tools and automations for real teams: what worked, what I measured and where things broke.</p>
    </>
  );

  return (
    <>
      <JsonLd data={schema} />
      <main id="main" className={night.page} data-hour="blog">
        {page === 1 ? <Camp posts={newest}>{intro}</Camp> : <header className={`${night.wrap} ${night.head}`}>{intro}</header>}
        <div className={`${night.wrap} blog-tools`}>
          <TagNav tags={tags} />
          <div><a href="/blog/rss.xml">RSS</a><ReadingToggle /></div>
          <SearchForm />
        </div>
        <div className={`${night.wrap} blog-list`}>
          {shown.map((entry) => <PostCard key={entry.href} entry={entry} label={entry === top ? label : undefined} />)}
          <Pagination base="/blog" page={page} pages={pages} />
        </div>
        {newsletterEnabled() ? (
          <SunriseEnd title="Get new posts by email" text="Practical notes on AI tools, RAG and automation, when a new post is out. No spam, unsubscribe in one click.">
            <NewsletterForm source="/blog" bare />
          </SunriseEnd>
        ) : <SunriseEnd title="Want this working on your own data?" text="Bring one task and a real example. We can work out what a first version would handle and how you’d know it works." />}
      </main>
      <Footer />
    </>
  );
}
