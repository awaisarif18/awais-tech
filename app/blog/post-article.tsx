import type { JSONContent } from "@tiptap/core";
import { ArrowLeft } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { analyseContent } from "../lib/blog/content";
import { PostBody } from "../lib/blog/render";
import { BookingLink, Footer } from "../components/site";

export type ArticleData = {
  title: string;
  excerpt: string;
  contentJson: JSONContent;
  author: ArticleAuthor;
  publishedAt: Date | null;
  updatedAt: Date;
  cover: { url: string; alt: string; width: number; height: number } | null;
  tags: { slug: string; name: string }[];
};

export type ArticleAuthor = {
  name: string;
  href: string;
  jobTitle: string;
  bio: string;
  avatar: { url: string; width: number; height: number } | null;
};

export function AuthorBox({ author }: { author: ArticleAuthor }) {
  return (
    <aside className="author-box" aria-label="About the author">
      {author.avatar ? (
        <Image src={author.avatar.url} alt="" width={author.avatar.width} height={author.avatar.height} sizes="72px" />
      ) : <span className="author-initial" aria-hidden="true">{author.name.slice(0, 1)}</span>}
      <div>
        <p className="author-label">Written by</p>
        <p className="author-name"><Link href={author.href}>{author.name}</Link></p>
        {author.jobTitle && <p className="author-role">{author.jobTitle}</p>}
        {author.bio && <p className="author-bio">{author.bio}</p>}
      </div>
    </aside>
  );
}

export const longDate = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Karachi" });

export function PostArticle({ post }: { post: ArticleData }) {
  const stats = analyseContent(post.contentJson);
  const toc = stats.headings.filter((heading) => heading.level <= 3);
  const published = post.publishedAt ?? post.updatedAt;
  const updatedLater = post.publishedAt && post.updatedAt.getTime() - post.publishedAt.getTime() > 24 * 60 * 60 * 1000;

  return (
    <>
      <main className="case-shell" id="main">
        <div className="case-topbar">
          <Link href="/blog"><ArrowLeft size={17} aria-hidden="true" /> Blog</Link>
        </div>
        <article>
          <header className="case-header">
            <h1>{post.title || "Untitled post"}</h1>
            {post.excerpt && <p>{post.excerpt}</p>}
            <p className="article-meta">
              By <Link href={post.author.href}>{post.author.name}</Link> · <time dateTime={published.toISOString()}>{longDate.format(published)}</time>
              {updatedLater && <> · Updated <time dateTime={post.updatedAt.toISOString()}>{longDate.format(post.updatedAt)}</time></>}
              {" "}· {stats.readingMinutes} min read
            </p>
            {post.tags.length > 0 && (
              <ul className="post-tags" aria-label="Tags">
                {post.tags.map((tag) => <li key={tag.slug}><Link href={`/blog?tag=${tag.slug}`}>{tag.name}</Link></li>)}
              </ul>
            )}
          </header>
          {post.cover && (
            <figure className="post-cover">
              <Image src={post.cover.url} alt={post.cover.alt} width={post.cover.width} height={post.cover.height} sizes="(max-width: 1080px) 92vw, 1020px" priority />
            </figure>
          )}
          <div className="post-layout">
            {toc.length >= 2 ? (
              <nav className="post-toc" aria-label="On this page">
                <p>On this page</p>
                <ol>
                  {toc.map((heading) => <li key={heading.id} className={`toc-${heading.level}`}><a href={`#${heading.id}`}>{heading.text}</a></li>)}
                </ol>
              </nav>
            ) : <div />}
            <div className="post-body">
              <PostBody doc={post.contentJson} />
              <AuthorBox author={post.author} />
            </div>
          </div>
        </article>
        <section className="case-section case-discovery">
          <h2>Want this working on your own data?</h2>
          <div className="case-prose">
            <p>Bring one task and a real example. We can work out what a first version would handle and how you’d know it works.</p>
            <BookingLink />
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
