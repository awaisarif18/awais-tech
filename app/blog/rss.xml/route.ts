import { connection } from "next/server";
import { siteName, siteUrl } from "../../content/seo";
import { loadAuthors } from "../../lib/blog/authors";
import { listPublishedPosts } from "../../lib/blog/posts";

const escape = (value: string) => value.replace(/[<>&'"]/g, (char) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", "'": "&apos;", '"': "&quot;" })[char]!);

export async function GET() {
  await connection();
  const posts = listPublishedPosts({ limit: 50 }).filter((post) => !post.noindex);
  const authors = loadAuthors();
  const items = posts.map((post) => {
    const url = `${siteUrl}/blog/${post.slug}`;
    return `    <item>
      <title>${escape(post.title)}</title>
      <link>${url}</link>
      <guid isPermaLink="true">${url}</guid>
      <pubDate>${(post.publishedAt ?? post.updatedAt).toUTCString()}</pubDate>
      <description>${escape(post.excerpt || post.seoDescription)}</description>
${authors.credited(post.authorIds).map((author) => `      <dc:creator>${escape(author.name)}</dc:creator>`).join("\n")}
    </item>`;
  });

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://purl.org/dc/elements/1.1/">
  <channel>
    <title>${escape(`${siteName} Blog`)}</title>
    <link>${siteUrl}/blog</link>
    <description>Practical write-ups on AI tools, RAG chatbots and automation.</description>
    <language>en</language>
    <atom:link href="${siteUrl}/blog/rss.xml" rel="self" type="application/rss+xml" />
${items.join("\n")}
  </channel>
</rss>
`;
  return new Response(xml, { headers: { "Content-Type": "application/rss+xml; charset=utf-8", "Cache-Control": "public, max-age=600", "X-Robots-Tag": "noindex" } });
}
