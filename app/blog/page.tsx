import type { Metadata } from "next";
import { ArrowLeft } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { connection } from "next/server";
import "@fontsource/barlow-semi-condensed/latin-600.css";
import "@fontsource-variable/atkinson-hyperlegible-next/wght.css";
import "./blog.css";
import { Footer } from "../components/site";
import { JsonLd } from "../components/json-ld";
import { homeImage, personId, siteName, siteUrl } from "../content/seo";
import { bylineText, loadAuthors } from "../lib/blog/authors";
import { listPublishedPosts, listTagsInUse } from "../lib/blog/posts";
import { mediaUrl } from "../lib/studio/media";
import { longDate } from "./post-article";

const title = "Blog: AI Tools, Automation and RAG in Practice";
const description = "Practical write-ups on building AI tools, RAG chatbots and automations that teams can rely on, with real results and the limits I found.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/blog", types: { "application/rss+xml": "/blog/rss.xml" } },
  openGraph: { type: "website", title, description, url: "/blog", siteName, images: [{ url: homeImage, alt: "Awais Arif looking out over mountains at sunset" }] },
  twitter: { card: "summary_large_image" },
};

/** Articles written as pages in the codebase, listed alongside studio posts. */
const staticArticles = [
  {
    slug: "/forward-deployed-engineer",
    title: "What Is a Forward Deployed Engineer?",
    excerpt: "A forward deployed engineer builds software inside a customer’s team. What the role involves, how it differs from similar jobs, and real examples.",
    publishedAt: new Date("2026-12-15T09:00:00Z"),
    tags: ["career"],
  },
];

export default async function BlogPage({ searchParams }: { searchParams: Promise<{ tag?: string }> }) {
  await connection();
  const { tag } = await searchParams;
  const tags = listTagsInUse();
  const activeTag = tags.find((item) => item.slug === tag);
  const posts = listPublishedPosts({ tag: activeTag?.slug });
  const authors = loadAuthors();

  const entries = [
    ...posts.map((post) => ({
      href: `/blog/${post.slug}`,
      title: post.title,
      excerpt: post.excerpt || post.seoDescription,
      author: bylineText(authors.credited(post.authorIds)),
      date: post.publishedAt ?? post.updatedAt,
      minutes: Math.max(1, Math.round(post.contentText.split(/\s+/).filter(Boolean).length / 225)),
      cover: post.cover ? { url: mediaUrl(post.cover), alt: post.cover.alt, width: post.cover.width, height: post.cover.height } : null,
    })),
    ...(activeTag ? [] : staticArticles.map((article) => ({ href: article.slug, title: article.title, excerpt: article.excerpt, author: authors.owner.name, date: article.publishedAt, minutes: 6, cover: null }))),
  ].sort((a, b) => b.date.getTime() - a.date.getTime());

  const schema = {
    "@context": "https://schema.org",
    "@type": "Blog",
    "@id": `${siteUrl}/blog#blog`,
    url: `${siteUrl}/blog`,
    name: `${siteName} Blog`,
    description,
    author: { "@id": personId },
    blogPost: entries.slice(0, 20).map((entry) => ({ "@type": "BlogPosting", headline: entry.title, url: `${siteUrl}${entry.href}`, datePublished: entry.date.toISOString() })),
  };

  return (
    <>
      <JsonLd data={schema} />
      <main className="case-shell" id="main">
        <div className="case-topbar">
          <Link href="/"><ArrowLeft size={17} aria-hidden="true" /> Home</Link>
          <a href="/blog/rss.xml">RSS</a>
        </div>
        <header className="case-header">
          <h1>{activeTag ? `Posts about ${activeTag.name}` : "Blog"}</h1>
          <p>Notes from building AI tools and automations for real teams: what worked, what I measured and where things broke.</p>
          {tags.length > 0 && (
            <nav className="blog-filter" aria-label="Filter by tag">
              <Link href="/blog" aria-current={!activeTag ? "page" : undefined}>All</Link>
              {tags.map((item) => <Link key={item.slug} href={`/blog?tag=${item.slug}`} aria-current={activeTag?.slug === item.slug ? "page" : undefined}>{item.name}</Link>)}
            </nav>
          )}
        </header>
        {entries.length === 0 ? (
          <p className="blog-empty">No posts with this tag yet. <Link href="/blog">See all posts</Link>.</p>
        ) : (
          <div className="blog-list">
            {entries.map((entry) => (
              <Link key={entry.href} href={entry.href} className={`blog-card${entry.cover ? "" : " blog-card--no-cover"}`}>
                {entry.cover && <Image src={entry.cover.url} alt={entry.cover.alt} width={entry.cover.width} height={entry.cover.height} sizes="(max-width: 760px) 92vw, 330px" />}
                <div>
                  <p className="blog-meta">{entry.author} · <time dateTime={entry.date.toISOString()}>{longDate.format(entry.date)}</time> · {entry.minutes} min read</p>
                  <h2>{entry.title}</h2>
                  {entry.excerpt && <p>{entry.excerpt}</p>}
                </div>
              </Link>
            ))}
          </div>
        )}
      </main>
      <Footer />
    </>
  );
}
