import Image from "next/image";
import Link from "next/link";
import { latestPosts } from "../../lib/blog/post-links";
import { longDate } from "../../lib/blog/dates";
import styles from "./home.module.css";
import { ridgePaths } from "../night/mountains";
import { Ridges } from "../night/ridges";

const drawnCover = ridgePaths([
  { seed: 9, frequency: 1.9, base: 760, height: 420, fill: "#a8655a" },
  { seed: 18, frequency: 2.4, base: 900, height: 420, fill: "#5b4657" },
  { seed: 33, frequency: 1.6, base: 1080, height: 380, fill: "#1a2433" },
], 120);

/** The newest post is large, the next two sit beside it. */
export function Posts() {
  const posts = latestPosts();
  return (
    <section className={styles.blog} aria-labelledby="latest-posts-title" data-sky="first" data-time="06:20">
      <div className={styles.wrap}>
        <h2 id="latest-posts-title">Latest From the Blog</h2>
        <div className={styles.posts}>
          {posts.map(({ href, title, excerpt, date, minutes, cover }, index) => (
            <Link key={href} href={href}>
              {cover
                ? <Image src={cover.url} alt="" width={cover.width} height={cover.height} sizes={index ? "(max-width: 800px) 92vw, 32vw" : "(max-width: 800px) 92vw, 56vw"} style={{ objectPosition: cover.position }} />
                : <Ridges className={styles.drawnCover} paths={drawnCover} />}
              <h3>{title}</h3>
              {index === 0 && <p>{excerpt}</p>}
              <p className={styles.small}><time dateTime={date.toISOString()}>{longDate.format(date)}</time>, {minutes} min read</p>
            </Link>
          ))}
        </div>
        <p className={styles.links}><Link href="/blog">All Posts</Link></p>
      </div>
    </section>
  );
}
