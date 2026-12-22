import "server-only";
import type { JSONContent } from "@tiptap/core";
import { renderToReactElement } from "@tiptap/static-renderer/pm/react";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { CodeBlock, HeadingAnchor, ZoomImage } from "../../blog/post-reading";
import { headingOutline } from "./content";
import { blogExtensions, type FaqItem } from "./extensions";
import { columnWidth, imageSize, imageSizes } from "./image-size";
import { isInternalLink } from "./seo";

const mediaPath = /^\/media\/\d{4}\/\d{2}\/[a-z0-9][a-z0-9-]{0,90}\.webp$/;

function safeHref(href: unknown): string | null {
  if (typeof href !== "string") return null;
  const value = href.trim();
  if (/^\/(?!\/)/.test(value)) return value;
  try {
    const url = new URL(value);
    return ["https:", "http:", "mailto:"].includes(url.protocol) ? url.toString() : null;
  } catch {
    return null;
  }
}

/** Accepts the embed URLs the editor saves and plain watch links. */
export function youtubeEmbed(src: unknown) {
  if (typeof src !== "string") return null;
  const id = src.match(/(?:youtube(?:-nocookie)?\.com\/(?:embed\/|shorts\/|watch\?(?:.*&)?v=)|youtu\.be\/)([\w-]{11})/)?.[1];
  if (!id) return null;
  const start = Number(src.match(/[?&](?:start|t)=(\d+)/)?.[1] ?? 0);
  return { id, url: `https://www.youtube-nocookie.com/embed/${id}${start ? `?start=${start}` : ""}` };
}

function SmartLink({ href, className, children }: { href: string; className?: string; children: ReactNode }) {
  if (href.startsWith("/")) return <Link href={href} className={className}>{children}</Link>;
  const external = !isInternalLink(href);
  return <a href={href} className={className} rel={external ? "noopener noreferrer" : undefined}>{children}</a>;
}

/** In a gallery, `share` is the part of the row the image takes. Images there are equally tall. */
function Figure({ attrs, gallery }: { attrs: Record<string, unknown>; gallery?: { share: number; width: number } }) {
  const src = String(attrs.src ?? "");
  if (!mediaPath.test(src)) return null;
  const width = Number(attrs.width) || 1600;
  const height = Number(attrs.height) || 900;
  const alt = String(attrs.alt ?? "");
  const caption = String(attrs.title ?? "");
  const size = gallery ? null : imageSize(attrs.size);
  const href = safeHref(attrs.href);
  const sizes = gallery ? `(max-width: 620px) 92vw, ${Math.ceil(gallery.width * gallery.share)}px` : imageSizes[size ?? "normal"];
  const picture = <Image src={src} alt={alt} width={width} height={height} sizes={sizes} />;
  return (
    <figure className={`post-figure${size ? ` post-figure--${size}` : ""}`} style={gallery && { flexGrow: width / height }}>
      {href
        ? <SmartLink href={href} className="post-image-link">{picture}</SmartLink>
        : <ZoomImage src={src} alt={alt} width={width} height={height} caption={caption}>{picture}</ZoomImage>}
      {caption && <figcaption>{caption}</figcaption>}
    </figure>
  );
}

/** `code` is the server-highlighted HTML for each code block, in order (see highlight.ts). */
export function PostBody({ doc, code = [] }: { doc: JSONContent; code?: { html: string; language: string }[] }) {
  const headings = headingOutline(doc);
  let headingIndex = 0;
  let codeIndex = 0;

  return renderToReactElement({
    content: doc,
    extensions: blogExtensions(),
    options: {
      nodeMapping: {
        heading: ({ node, children }) => {
          const id = headings[headingIndex++]?.id;
          const level = Math.min(4, Math.max(2, Number(node.attrs.level)));
          const Tag = `h${level}` as "h2" | "h3" | "h4";
          return <Tag id={id}>{children}{id && <HeadingAnchor id={id} />}</Tag>;
        },
        codeBlock: ({ children }) => {
          const highlighted = code[codeIndex++];
          return highlighted ? <CodeBlock html={highlighted.html} language={highlighted.language} /> : <pre><code>{children}</code></pre>;
        },
        image: ({ node }) => <Figure attrs={node.attrs} />,
        gallery: ({ node }) => {
          const images = node.children.filter((image) => mediaPath.test(String(image.attrs.src ?? "")));
          if (images.length < 2) return images.length ? <Figure attrs={images[0].attrs} /> : null;
          const ratio = (image: (typeof images)[number]) => (Number(image.attrs.width) || 1600) / (Number(image.attrs.height) || 900);
          const total = images.reduce((sum, image) => sum + ratio(image), 0);
          const wide = node.attrs.size === "wide";
          return (
            <div className={`post-gallery${wide ? " post-gallery--wide" : ""}`}>
              {images.map((image, index) => <Figure key={index} attrs={image.attrs} gallery={{ share: ratio(image) / total, width: wide ? columnWidth.wide : columnWidth.normal }} />)}
            </div>
          );
        },
        youtube: ({ node }) => {
          const video = youtubeEmbed(node.attrs.src);
          if (!video) return null;
          return (
            <div className="post-video">
              <iframe
                src={video.url}
                title="YouTube video"
                loading="lazy"
                allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                referrerPolicy="strict-origin-when-cross-origin"
                allowFullScreen
              />
            </div>
          );
        },
        callout: ({ node, children }) => <aside className={`post-callout post-callout--${["note", "tip", "warning"].includes(node.attrs.tone) ? node.attrs.tone : "note"}`}>{children}</aside>,
        ctaButton: ({ node }) => {
          const href = safeHref(node.attrs.href);
          if (!href || !node.attrs.label) return null;
          return (
            <p className="post-cta">
              <SmartLink href={href} className={`action${node.attrs.variant === "primary" ? " action--primary" : ""}`}>{String(node.attrs.label)}</SmartLink>
            </p>
          );
        },
        faq: ({ node }) => {
          const items = ((node.attrs.items ?? []) as FaqItem[]).filter((item) => item.question?.trim() && item.answer?.trim());
          if (!items.length) return null;
          return (
            <div className="post-faq">
              {items.map((item, index) => (
                <details key={index} open={index === 0}>
                  <summary>{item.question}</summary>
                  <p>{item.answer}</p>
                </details>
              ))}
            </div>
          );
        },
        table: ({ children }) => (
          <div className="post-table">
            <table><tbody>{children}</tbody></table>
          </div>
        ),
      },
      markMapping: {
        link: ({ mark, children }) => {
          const href = safeHref(mark.attrs.href);
          return href ? <SmartLink href={href}>{children}</SmartLink> : <>{children}</>;
        },
      },
    },
  });
}
