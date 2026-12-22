import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { longDate } from "../lib/blog/dates";
import { latestPosts, postsForPage, type PostLink } from "../lib/blog/post-links";

function PostCards({ posts }: { posts: PostLink[] }) {
  return (
    <div className="blog-links">
      {posts.map(({ href, title, excerpt, date, minutes }) => (
        <Link key={href} href={href} className="more-project">
          <p className="blog-link-meta"><time dateTime={date.toISOString()}>{longDate.format(date)}</time> · {minutes} min read</p>
          <h3>{title}</h3>
          <p>{excerpt}</p>
          <span className="more-project-cta">Read Article <ArrowRight size={16} aria-hidden="true" /></span>
        </Link>
      ))}
    </div>
  );
}

/** The newest posts on the homepage. */
export function LatestPosts() {
  return (
    <section className="section-shell latest-posts" aria-labelledby="latest-posts-title">
      <h2 id="latest-posts-title" className="section-title">Latest From the Blog</h2>
      <PostCards posts={latestPosts()} />
      <Link className="service-link all-projects-link" href="/blog">All posts <ArrowRight size={16} aria-hidden="true" /></Link>
    </section>
  );
}

/** Posts chosen for a service page or case study. Nothing shows when there are none. */
export function PagePosts({ page }: { page: string }) {
  const posts = postsForPage(page);
  if (!posts.length) return null;
  return (
    <section className="case-section" aria-labelledby="page-posts-title">
      <h2 id="page-posts-title">From the blog</h2>
      <PostCards posts={posts} />
    </section>
  );
}
