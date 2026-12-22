import type { Metadata } from "next";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import "@fontsource/barlow-semi-condensed/latin-600.css";
import "@fontsource-variable/atkinson-hyperlegible-next/wght.css";
import "../blog.css";
import { Footer } from "../../components/site";
import { staticArticles } from "../../content/post-pages";
import { loadAuthors } from "../../lib/blog/authors";
import { pageOf } from "../../lib/blog/list-pages";
import { listPublishedPosts, listTagsInUse, tagNamesByPost } from "../../lib/blog/posts";
import { search, searchTerms, snippet } from "../../lib/blog/search";
import { Pagination, PostCard, postEntry, SearchForm, TagNav } from "../post-list";
import { ReadingToggle } from "../reading-mode";

type Props = { searchParams: Promise<{ q?: string | string[]; page?: string | string[] }> };

/** Search engines skip result pages: they only repeat what's on the blog. */
export const metadata: Metadata = { title: "Search the Blog", robots: { index: false, follow: true } };

function findPosts(terms: string[]) {
  const authors = loadAuthors();
  const tags = tagNamesByPost();
  const items = [
    ...listPublishedPosts({ limit: 1000 }).map((post) => ({
      entry: postEntry(post, authors),
      text: { title: post.title, tags: tags.get(post.id) ?? [], summary: post.excerpt || post.seoDescription, body: post.contentText },
    })),
    ...staticArticles.map((article) => ({
      entry: { href: article.slug, title: article.title, excerpt: article.excerpt, author: authors.owner.name, date: article.publishedAt, minutes: article.minutes, cover: null },
      text: { title: article.title, tags: [], summary: article.excerpt, body: "" },
    })),
  ].sort((a, b) => b.entry.date.getTime() - a.entry.date.getTime());
  return search(items, (item) => item.text, terms);
}

export default async function SearchPage({ searchParams }: Props) {
  const { q, page: param } = await searchParams;
  await connection();
  const query = (typeof q === "string" ? q : "").trim().slice(0, 100);
  const terms = searchTerms(query);
  const found = findPosts(terms);
  const list = pageOf(found.items, param);
  if (!list) notFound();
  const count = found.items.length;

  return (
    <>
      <main className="case-shell" id="main">
        <div className="case-topbar">
          <Link href="/blog"><ArrowLeft size={17} aria-hidden="true" /> Blog</Link>
          <ReadingToggle />
        </div>
        <header className="case-header">
          <h1>Search the Blog</h1>
          <SearchForm query={query} />
          {query && (
            <p role="status">
              {count === 0 ? `Nothing found for “${query}”. Try fewer or simpler words, or pick a tag.`
                : found.partial ? `No post has all of those words. ${count === 1 ? "This one comes" : "These come"} closest.`
                : `${count} ${count === 1 ? "post" : "posts"} for “${query}”`}
            </p>
          )}
          {count === 0 && <TagNav tags={listTagsInUse()} active="" />}
        </header>
        <div className="blog-list">
          {list.items.map(({ entry, text }) => (
            <PostCard
              key={entry.href}
              entry={{ ...entry, excerpt: snippet(text, terms).map((part, index) => (part.hit ? <mark key={index}>{part.text}</mark> : part.text)) }}
            />
          ))}
          <Pagination base={`/blog/search?q=${encodeURIComponent(query)}`} page={list.page} pages={list.pages} />
        </div>
      </main>
      <Footer />
    </>
  );
}
