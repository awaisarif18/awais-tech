import type { Metadata } from "next";
import { ArrowLeft } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { cache } from "react";
import "@fontsource/barlow-semi-condensed/latin-600.css";
import "@fontsource-variable/atkinson-hyperlegible-next/wght.css";
import "../../blog.css";
import { Footer } from "../../../components/site";
import { JsonLd } from "../../../components/json-ld";
import { siteName, siteUrl } from "../../../content/seo";
import { authorPath, authorSchema, getAuthorBySlug } from "../../../lib/blog/authors";
import { focusPosition } from "../../../lib/blog/content";
import { listPublishedPosts } from "../../../lib/blog/posts";
import { mediaUrl } from "../../../lib/studio/media";
import { longDate } from "../../../lib/blog/dates";
import { ReadingToggle } from "../../reading-mode";

type Props = { params: Promise<{ slug: string }> };

const linkLabels = { website: "Website", linkedin: "LinkedIn", x: "X", github: "GitHub" } as const;

/** An author page exists only while the person is credited on at least one live post. */
const loadAuthor = cache(async (slug: string) => {
  await connection();
  const author = getAuthorBySlug(slug);
  if (!author) return null;
  const posts = listPublishedPosts({ author: { id: author.id, isOwner: author.isOwner } });
  return posts.length ? { author, posts } : null;
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const found = await loadAuthor(slug);
  if (!found) return { title: "Author not found", robots: { index: false } };
  const { author, posts } = found;
  const title = `${author.name}${author.jobTitle ? `, ${author.jobTitle}` : ""}`;
  const description = (author.bio || `Articles by ${author.name} on the ${siteName} blog.`).slice(0, 160);
  return {
    title: `Posts by ${title}`,
    description,
    alternates: { canonical: authorPath(author) },
    robots: posts.every((post) => post.noindex) ? { index: false, follow: true } : undefined,
    openGraph: { type: "profile", title, description, url: authorPath(author), siteName, ...(author.avatar ? { images: [{ url: author.avatar.url }] } : {}) },
  };
}

export default async function AuthorPage({ params }: Props) {
  const { slug } = await params;
  const found = await loadAuthor(slug);
  if (!found) notFound();
  const { author, posts } = found;
  const url = `${siteUrl}${authorPath(author)}`;
  const links = (Object.keys(linkLabels) as (keyof typeof linkLabels)[]).filter((key) => author.links[key]);

  const schema = {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    "@id": `${url}#page`,
    url,
    name: `Posts by ${author.name}`,
    mainEntity: authorSchema(author),
    hasPart: posts.slice(0, 20).map((post) => ({ "@type": "BlogPosting", headline: post.title, url: `${siteUrl}/blog/${post.slug}`, datePublished: post.publishedAt?.toISOString() })),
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
          <div className="author-hero">
            {author.avatar ? (
              <Image src={author.avatar.url} alt="" width={author.avatar.width} height={author.avatar.height} sizes="112px" priority />
            ) : <span className="author-initial" aria-hidden="true">{author.name.slice(0, 1)}</span>}
            <div>
              <h1>{author.name}</h1>
              {author.jobTitle && <p>{author.jobTitle}</p>}
            </div>
          </div>
          {author.bio && <p>{author.bio}</p>}
          {author.isOwner && <p><Link href="/">More about my work →</Link></p>}
          {links.length > 0 && (
            <ul className="author-links" aria-label="Links">
              {links.map((key) => <li key={key}><a href={author.links[key]} rel="me noopener noreferrer" target="_blank">{linkLabels[key]}</a></li>)}
            </ul>
          )}
        </header>
        <h2 className="visually-hidden">Posts</h2>
        <div className="blog-list">
          {posts.map((post) => {
            const date = post.publishedAt ?? post.updatedAt;
            const cover = post.cover ? { url: mediaUrl(post.cover), alt: post.cover.alt, width: post.cover.width, height: post.cover.height } : null;
            return (
              <Link key={post.id} href={`/blog/${post.slug}`} className={`blog-card${cover ? "" : " blog-card--no-cover"}`}>
                {cover && <Image src={cover.url} alt={cover.alt} width={cover.width} height={cover.height} sizes="(max-width: 760px) 92vw, 330px" style={{ objectPosition: focusPosition(post.coverFocus, cover) }} />}
                <div>
                  <p className="blog-meta"><time dateTime={date.toISOString()}>{longDate.format(date)}</time></p>
                  <h3>{post.title}</h3>
                  {(post.excerpt || post.seoDescription) && <p>{post.excerpt || post.seoDescription}</p>}
                </div>
              </Link>
            );
          })}
        </div>
      </main>
      <Footer />
    </>
  );
}
