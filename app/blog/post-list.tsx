import { ArrowLeft, ArrowRight, Search } from "lucide-react";
import Image from "next/image";
import Form from "next/form";
import Link from "next/link";
import type { ReactNode } from "react";
import { Ridges } from "../components/night/ridges";
import { dawnRidges } from "../components/night/sunrise-end";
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

/** With a label, the card is the large one at the top of the blog. Without a cover, it gets a drawn sunrise. */
export function PostCard({ entry, label }: { entry: ListEntry; label?: string }) {
  return (
    <Link href={entry.href} className={`blog-card${label ? " blog-card--featured" : ""}`}>
      <div className="blog-cover">
        {entry.cover ? (
          <Image
            src={entry.cover.url} alt={entry.cover.alt} width={entry.cover.width} height={entry.cover.height}
            sizes={label ? "(max-width: 800px) 92vw, 56vw" : "(max-width: 800px) 92vw, 640px"}
            preload={Boolean(label)} style={{ objectPosition: entry.cover.position }}
          />
        ) : <Ridges paths={dawnRidges} />}
      </div>
      <div>
        {label && <p className="blog-label">{label}</p>}
        <h2>{entry.title}</h2>
        {entry.excerpt && <p>{entry.excerpt}</p>}
        <p className="blog-meta">{entry.author} · <time dateTime={entry.date.toISOString()}>{longDate.format(entry.date)}</time> · {entry.minutes} min read</p>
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

/** The three tags with the most posts, and the rest behind "All topics". The open one always shows. */
export function TagNav({ tags, active }: { tags: { slug: string; name: string; count: number }[]; active?: string }) {
  if (!tags.length) return null;
  const top = [...tags].sort((a, b) => b.count - a.count).slice(0, 3).map((tag) => tag.slug);
  const shown = tags.filter((tag) => top.includes(tag.slug) || tag.slug === active);
  const rest = tags.filter((tag) => !shown.includes(tag));
  const link = (tag: { slug: string; name: string }) => <li key={tag.slug}><Link href={tagPath(tag.slug)} aria-current={active === tag.slug ? "page" : undefined}>{tag.name}</Link></li>;
  return (
    <nav className="blog-topics" aria-label="Topics">
      <ul>
        {active !== undefined && <li><Link href="/blog">All posts</Link></li>}
        {shown.map(link)}
      </ul>
      {rest.length > 0 && <details><summary>All topics</summary><ul>{rest.map(link)}</ul></details>}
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
