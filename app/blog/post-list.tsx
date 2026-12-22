import { ArrowLeft, ArrowRight, Search } from "lucide-react";
import Image from "next/image";
import Form from "next/form";
import Link from "next/link";
import type { ReactNode } from "react";
import { bylineText, type loadAuthors } from "../lib/blog/authors";
import { focusPosition } from "../lib/blog/content";
import { longDate } from "../lib/blog/dates";
import { pagePath, tagPath } from "../lib/blog/list-pages";
import type { listPublishedPosts } from "../lib/blog/posts";
import { mediaUrl } from "../lib/studio/media";

export type ListEntry = {
  href: string; title: string; excerpt: ReactNode; author: string; date: Date; minutes: number;
  cover: { url: string; alt: string; width: number; height: number; position: string } | null;
};

export function postEntry(post: ReturnType<typeof listPublishedPosts>[number], authors: ReturnType<typeof loadAuthors>): ListEntry {
  return {
    href: `/blog/${post.slug}`,
    title: post.title,
    excerpt: post.excerpt || post.seoDescription,
    author: bylineText(authors.credited(post.authorIds)),
    date: post.publishedAt ?? post.updatedAt,
    minutes: Math.max(1, Math.round(post.contentText.split(/\s+/).filter(Boolean).length / 225)),
    cover: post.cover ? { url: mediaUrl(post.cover), alt: post.cover.alt, width: post.cover.width, height: post.cover.height, position: focusPosition(post.coverFocus, post.cover) } : null,
  };
}

/** With a label, the card is the large one at the top of the blog. */
export function PostCard({ entry, label }: { entry: ListEntry; label?: string }) {
  return (
    <Link href={entry.href} className={`blog-card${entry.cover ? "" : " blog-card--no-cover"}${label ? " blog-card--featured" : ""}`}>
      {entry.cover && (
        <Image
          src={entry.cover.url} alt={entry.cover.alt} width={entry.cover.width} height={entry.cover.height}
          sizes={label ? "(max-width: 760px) 92vw, 620px" : "(max-width: 760px) 92vw, 330px"}
          preload={Boolean(label)} style={{ objectPosition: entry.cover.position }}
        />
      )}
      <div>
        {label && <p className="blog-label">{label}</p>}
        <p className="blog-meta">{entry.author} · <time dateTime={entry.date.toISOString()}>{longDate.format(entry.date)}</time> · {entry.minutes} min read</p>
        <h2>{entry.title}</h2>
        {entry.excerpt && <p>{entry.excerpt}</p>}
      </div>
    </Link>
  );
}

/** Works without JavaScript too: it's an ordinary form that opens the search page. */
export function SearchForm({ query = "" }: { query?: string }) {
  return (
    <Form action="/blog/search" className="blog-search" role="search">
      <label className="visually-hidden" htmlFor="blog-search">Search the blog</label>
      <input key={query} id="blog-search" type="search" name="q" defaultValue={query} maxLength={100} required placeholder="Search posts" />
      <button className="action"><Search size={17} aria-hidden="true" /> Search</button>
    </Form>
  );
}

/** The tags with the most posts, so the row stays short as tags add up. The open one always shows. */
export function TagNav({ tags, active }: { tags: { slug: string; name: string; count: number }[]; active?: string }) {
  if (!tags.length) return null;
  const top = new Set([...tags].sort((a, b) => b.count - a.count).slice(0, 12).map((tag) => tag.slug));
  return (
    <nav className="blog-filter" aria-label="Tags">
      <Link href="/blog" aria-current={active === undefined ? "page" : undefined}>All</Link>
      {tags.filter((tag) => top.has(tag.slug) || tag.slug === active).map((tag) => (
        <Link key={tag.slug} href={tagPath(tag.slug)} aria-current={active === tag.slug ? "page" : undefined}>{tag.name}</Link>
      ))}
    </nav>
  );
}

export function Pagination({ base, page, pages }: { base: string; page: number; pages: number }) {
  if (pages < 2) return null;
  return (
    <nav className="blog-pages" aria-label="Pages">
      {page > 1 ? <Link href={pagePath(base, page - 1)} rel="prev"><ArrowLeft size={17} aria-hidden="true" /> Newer</Link> : <span />}
      <span>Page {page} of {pages}</span>
      {page < pages ? <Link href={pagePath(base, page + 1)} rel="next">Older <ArrowRight size={17} aria-hidden="true" /></Link> : <span />}
    </nav>
  );
}
