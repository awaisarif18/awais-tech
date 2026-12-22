import type { JSONContent } from "@tiptap/core";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { linkTerms } from "../../../content/link-terms";
import { appointmentUrl } from "../../../content/profile";
import { projects } from "../../../content/projects";
import { services } from "../../../content/seo";
import { listAuthorOptions } from "../../../lib/blog/authors";
import { getPostForEditor, listPublishedPosts, listReviews, listSeries, PostError } from "../../../lib/blog/posts";
import { viewCounts } from "../../../lib/blog/views";
import { listSends } from "../../../lib/newsletter-send";
import { broadcastsEnabled } from "../../../lib/newsletter-sync";
import { listComments } from "../../../lib/studio/comments";
import { getMedia, mediaUrl } from "../../../lib/studio/media";
import { can, requireStudioUser } from "../../../lib/studio/session";
import { StudioShell } from "../../studio-shell";
import { PostEditor } from "./post-editor";

export const metadata: Metadata = { title: "Edit post" };

export default async function EditPostPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireStudioUser();
  const { id } = await params;
  let post;
  try {
    post = getPostForEditor(user, id);
  } catch (error) {
    if (error instanceof PostError) notFound();
    throw error;
  }

  const linkTargets = [
    { href: appointmentUrl, label: "Book a discovery call", kind: "Calendar" },
    { href: "/", label: "Home", kind: "Page" },
    { href: "/projects", label: "Projects", kind: "Page" },
    { href: "/blog", label: "Blog", kind: "Page" },
    { href: "/forward-deployed-engineer", label: "What is a forward deployed engineer?", kind: "Article" },
    ...services.flatMap((service) => (service.link && !service.link.href.startsWith("/projects/") ? [{ href: service.link.href, label: service.name, kind: "Service" }] : [])),
    ...projects.map((project) => ({ href: `/projects/${project.slug}`, label: project.title, kind: "Case study" })),
    ...listPublishedPosts({ limit: 100 }).filter((other) => other.id !== post.id).map((other) => ({ href: `/blog/${other.slug}`, label: other.title, kind: "Post", terms: [other.focusKeyword, other.title].filter(Boolean) })),
  ].map((target) => ({ terms: linkTerms[target.href], ...target }));

  // The editor only needs the current cover; everything else comes from the library window.
  const cover = post.coverMediaId ? getMedia(post.coverMediaId) : null;
  const library = cover ? [{ id: cover.id, url: mediaUrl(cover), alt: cover.alt, width: cover.width, height: cover.height }] : [];

  return (
    <StudioShell user={user} section="editor">
      <PostEditor
        initial={{
          id: post.id,
          version: post.version,
          status: post.status,
          publishedAt: post.publishedAt?.toISOString() ?? null,
          title: post.title,
          slug: post.slug,
          excerpt: post.excerpt,
          contentJson: post.contentJson as JSONContent,
          seoTitle: post.seoTitle,
          seoDescription: post.seoDescription,
          focusKeyword: post.focusKeyword,
          canonicalUrl: post.canonicalUrl,
          noindex: post.noindex,
          coverMediaId: post.coverMediaId,
          coverFocus: post.coverFocus,
          tags: post.tags,
          authorName: post.authorName ?? user.name,
          source: post.source,
          hasPending: post.hasPending,
          authorIds: post.authorIds,
          nextPostId: post.nextPostId,
          showOn: post.showOn,
          seriesName: post.seriesName,
          seriesPart: post.seriesPart,
          archivedToId: post.archivedToId,
          featured: post.featured,
        }}
        newsletter={{ enabled: broadcastsEnabled(), sends: can.publish(user) ? listSends(post.id) : [] }}
        canPublish={can.publish(user)}
        library={library}
        linkTargets={linkTargets}
        seriesOptions={listSeries(user, post.id)}
        userId={user.id}
        authorOptions={listAuthorOptions()}
        livePosts={listPublishedPosts({ limit: 300 }).filter((other) => other.id !== post.id).map((other) => ({ id: other.id, title: other.title }))}
        comments={listComments(user, post.id)}
        views={viewCounts().get(post.id) ?? null}
        reviews={listReviews(post.id).map((review) => ({ ...review, createdAt: review.createdAt.toISOString() }))}
      />
    </StudioShell>
  );
}
