import type { JSONContent } from "@tiptap/core";
import Image from "next/image";
import Link from "next/link";
import { analyseContent } from "../lib/blog/content";
import { longDate } from "../lib/blog/dates";
import { tagPath } from "../lib/blog/list-pages";
import type { SeriesView } from "../lib/blog/posts";
import { PostBody } from "../lib/blog/render";
import { NewsletterForm } from "../components/newsletter-form";
import { PostToc, ShareLinks } from "./post-reading";
import { ReadingToggle } from "./reading-mode";
import { readingRidge } from "./reading-ridge";
import { ReadingSun } from "./reading-sun";
import night from "../components/night/night.module.css";
import { Ridges } from "../components/night/ridges";
import { SunriseEnd } from "../components/night/sunrise-end";
import { Footer } from "../components/site";

export type ArticleData = {
  title: string;
  excerpt: string;
  contentJson: JSONContent;
  authors: ArticleAuthor[];
  next?: ArticleNext | null;
  series?: SeriesView | null;
  /** Server-highlighted code blocks, in order. */
  code?: { html: string; language: string }[];
  /** Other posts sharing tags. */
  related?: { href: string; title: string; date: Date }[];
  /** The full address, for share links. Hidden in previews. */
  shareUrl?: string;
  /** The page the newsletter signup is on; null hides the form (email isn't set up). */
  newsletterSource?: string | null;
  publishedAt: Date | null;
  updatedAt: Date;
  cover: { url: string; alt: string; width: number; height: number } | null;
  tags: { slug: string; name: string }[];
};

export type ArticleNext = {
  id?: string;
  /** It's the next part of this post's series. */
  inSeries?: boolean;
  href: string;
  title: string;
  excerpt: string;
  minutes: number;
  cover: { url: string; alt: string; width: number; height: number; position: string } | null;
};

export type ArticleAuthor = {
  name: string;
  href: string;
  jobTitle: string;
  bio: string;
  avatar: { url: string; width: number; height: number } | null;
};

export function AuthorBox({ author, label = "Written by" }: { author: ArticleAuthor; label?: string }) {
  return (
    <aside className="author-box" aria-label="About the author">
      {author.avatar ? (
        <Image src={author.avatar.url} alt="" width={author.avatar.width} height={author.avatar.height} sizes="72px" />
      ) : <span className="author-initial" aria-hidden="true">{author.name.slice(0, 1)}</span>}
      <div>
        <p className="author-label">{label}</p>
        <p className="author-name"><Link href={author.href}>{author.name}</Link></p>
        {author.jobTitle && <p className="author-role">{author.jobTitle}</p>}
        {author.bio && <p className="author-bio">{author.bio}</p>}
      </div>
    </aside>
  );
}

/** "By A", "By A, with B", "By A, with B and C", each name linking to its author page. */
export function Byline({ authors }: { authors: Pick<ArticleAuthor, "name" | "href">[] }) {
  const [lead, ...rest] = authors;
  if (!lead) return null;
  const link = (author: Pick<ArticleAuthor, "name" | "href">) => <Link key={author.href} href={author.href}>{author.name}</Link>;
  return (
    <>
      By {link(lead)}
      {rest.length > 0 && (
        <>
          , with{" "}
          {rest.map((author, index) => (
            <span key={author.href}>
              {index > 0 && (index === rest.length - 1 ? " and " : ", ")}
              {link(author)}
            </span>
          ))}
        </>
      )}
    </>
  );
}

export function PostArticle({ post }: { post: ArticleData }) {
  const stats = analyseContent(post.contentJson);
  const toc = stats.headings.filter((heading) => heading.level <= 3);
  const published = post.publishedAt ?? post.updatedAt;
  const updatedLater = post.publishedAt && post.updatedAt.getTime() - post.publishedAt.getTime() > 24 * 60 * 60 * 1000;

  return (
    <>
      <main id="main" className={night.page} data-hour="blog">
        <div className="post-page">
          <article>
            <header className={`${night.wrap} ${night.head} post-head`}>
              <h1>{post.title || "Untitled post"}</h1>
              {post.excerpt && <p className={night.lede}>{post.excerpt}</p>}
              <p className="post-meta">
                <Byline authors={post.authors} /> · <time dateTime={published.toISOString()}>{longDate.format(published)}</time>
                {updatedLater && <> · Updated <time dateTime={post.updatedAt.toISOString()}>{longDate.format(post.updatedAt)}</time></>}
                {" "}· {stats.readingMinutes} min read
              </p>
              <div className="post-labels">
                {post.tags.length > 0 && (
                  <ul aria-label="Tags">
                    {post.tags.map((tag) => <li key={tag.slug}><Link href={tagPath(tag.slug)}>{tag.name}</Link></li>)}
                  </ul>
                )}
                <ReadingToggle />
              </div>
            </header>
            {post.cover && (
              <figure className={`${night.wrap} post-cover`}>
                <Image src={post.cover.url} alt={post.cover.alt} width={post.cover.width} height={post.cover.height} sizes="(max-width: 1500px) 92vw, 1360px" loading="eager" fetchPriority="high" />
              </figure>
            )}
            <div className={`${night.wrap} post-layout`}>
              {toc.length >= 2 ? <div className="post-toc-wrap"><PostToc items={toc} /></div> : <div />}
              <div className="post-body">
                {post.series && (
                  <details className="post-series">
                    <summary>Part {post.series.position} of {post.series.parts.length} · {post.series.name}</summary>
                    <ol>
                      {post.series.parts.map((part, index) => (
                        <li key={part.id}>{index + 1 === post.series!.position ? <span aria-current="page">{part.title || "Untitled post"}</span> : <Link href={`/blog/${part.slug}`}>{part.title}</Link>}</li>
                      ))}
                    </ol>
                  </details>
                )}
                <PostBody doc={post.contentJson} code={post.code} />
                {post.shareUrl && <ShareLinks url={post.shareUrl} title={post.title} />}
                {post.authors.map((author, index) => <AuthorBox key={author.href} author={author} label={index === 0 ? "Written by" : "With"} />)}
                {post.next && (
                  <aside className="continue-reading" aria-labelledby="continue-reading-title">
                    <p className="author-label" id="continue-reading-title">{post.next.inSeries ? "Next in this series" : "Continue reading"}</p>
                    <Link href={post.next.href} className={`continue-card${post.next.cover ? "" : " continue-card--no-cover"}`}>
                      {post.next.cover && <Image src={post.next.cover.url} alt={post.next.cover.alt} width={post.next.cover.width} height={post.next.cover.height} sizes="(max-width: 760px) 92vw, 240px" style={{ objectPosition: post.next.cover.position }} />}
                      <span>
                        <strong>{post.next.title}</strong>
                        {post.next.excerpt && <span className="continue-excerpt">{post.next.excerpt}</span>}
                        <span className="continue-meta">{post.next.minutes} min read →</span>
                      </span>
                    </Link>
                  </aside>
                )}
                {post.related && post.related.length > 0 && (
                  <aside className="related-posts" aria-labelledby="related-title">
                    <p className="author-label" id="related-title">More on this topic</p>
                    <ul>
                      {post.related.map((item) => (
                        <li key={item.href}>
                          <Link href={item.href}>{item.title}</Link>
                          <time dateTime={item.date.toISOString()}>{longDate.format(item.date)}</time>
                        </li>
                      ))}
                    </ul>
                  </aside>
                )}
                {post.newsletterSource && <NewsletterForm source={post.newsletterSource} />}
              </div>
            </div>
          </article>
          <ReadingSun minutes={stats.readingMinutes}><Ridges paths={readingRidge} /></ReadingSun>
        </div>
        <SunriseEnd title="Want this working on your own data?" text="Bring one task and a real example. We can work out what a first version would handle and how you’d know it works." />
      </main>
      <Footer />
    </>
  );
}
