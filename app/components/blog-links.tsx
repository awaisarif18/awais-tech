import Link from "next/link";
import { longDate } from "../lib/blog/dates";
import { postsForPage } from "../lib/blog/post-links";
import night from "./night/night.module.css";

/** Posts chosen for a service page or case study. Nothing shows when there are none. */
export function PagePosts({ page }: { page: string }) {
  const posts = postsForPage(page);
  if (!posts.length) return null;
  return (
    <section className={`${night.wrap} ${night.posts}`} aria-labelledby="page-posts-title">
      <h2 id="page-posts-title">From the blog</h2>
      <ul>
        {posts.map(({ href, title, excerpt, date, minutes }) => (
          <li key={href}>
            <Link href={href}>
              <h3>{title}</h3>
              <p>{excerpt}</p>
              <p className={night.proof}><time dateTime={date.toISOString()}>{longDate.format(date)}</time> · {minutes} min read</p>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
