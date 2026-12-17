import { ImageResponse } from "next/og";
import { getPublishedPost } from "../../../lib/blog/posts";

/** A branded social image for posts without a cover image. */
export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const post = getPublishedPost((await params).slug);
  if (!post) return new Response("Not found", { status: 404 });
  const title = post.title.length > 110 ? `${post.title.slice(0, 107)}…` : post.title;

  return new ImageResponse(
    (
      <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: "100%", height: "100%", padding: "72px 80px", background: "#0c1218", color: "#f0ece1", fontFamily: "sans-serif" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 16, color: "#92c6b8", fontSize: 30, fontWeight: 700 }}>
          <div style={{ width: 56, height: 6, background: "#f1794a" }} />
          Blog
        </div>
        <div style={{ display: "flex", fontSize: title.length > 60 ? 62 : 76, fontWeight: 800, lineHeight: 1.08, letterSpacing: -1.5 }}>{title}</div>
        <div style={{ display: "flex", justifyContent: "space-between", color: "#aab4ba", fontSize: 30 }}>
          <span>Awais Arif · Forward Deployed AI Engineer</span>
          <span>awaisarif.tech</span>
        </div>
      </div>
    ),
    { width: 1200, height: 630, headers: { "Cache-Control": "public, max-age=86400" } },
  );
}
