"use client";

import { Check, Copy, Link2, X } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";

/** Copies text. Falls back to the older method where the clipboard is blocked, as in some in-app browsers. */
async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const field = document.createElement("textarea");
    field.value = text;
    field.style.cssText = "position:fixed;inset:0 auto auto 0;opacity:0";
    document.body.append(field);
    field.select();
    try {
      return document.execCommand("copy");
    } catch {
      return false;
    } finally {
      field.remove();
    }
  }
}

/** Runs a copy and reports the result for a moment. */
function useCopy() {
  const [result, setResult] = useState<"copied" | "failed" | null>(null);
  const copy = async (text: string) => {
    setResult(await copyText(text) ? "copied" : "failed");
    window.setTimeout(() => setResult(null), 1800);
  };
  return [result, copy] as const;
}

type TocItem = { id: string; text: string; level: number };

/**
 * Desktop: stays beside the text, points at the section being read and opens only that part's smaller sections, so the
 * list stays short. Scrolling over it scrolls the page; if it is still too tall, it moves along by itself.
 * Phones: collapsed, with every section.
 */
export function PostToc({ items }: { items: TocItem[] }) {
  const [current, setCurrent] = useState(0);
  const trail = useRef<HTMLElement>(null);

  useEffect(() => {
    let tops: number[] = [], frame = 0;
    function look() {
      frame = 0;
      // The last heading above this line is the section being read, whichever way and however fast it got there.
      const line = window.scrollY + window.innerHeight * .35;
      setCurrent(Math.max(0, tops.findLastIndex((top) => top <= line)));
    }
    function ask() {
      frame ||= requestAnimationFrame(look);
    }
    function measure() {
      tops = items.map(({ id }) => (document.getElementById(id)?.getBoundingClientRect().top ?? Infinity) + window.scrollY);
      ask();
    }
    measure();
    // Images, fonts and opened answers move the headings below them.
    const resized = new ResizeObserver(measure);
    resized.observe(document.body);
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", ask, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      resized.disconnect();
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", ask);
    };
  }, [items]);

  // Keeps the current section in the middle of a list that is taller than the screen, also while its parts open and close.
  useEffect(() => {
    const nav = trail.current!, list = nav.querySelector("ol")!;
    const follow = () => {
      const link = list.children[current] as HTMLElement | undefined;
      if (link) nav.scrollTop += link.getBoundingClientRect().top - nav.getBoundingClientRect().top - nav.clientHeight / 2 + link.offsetHeight / 2;
      nav.toggleAttribute("data-above", nav.scrollTop > 4);
      nav.toggleAttribute("data-below", nav.scrollTop < nav.scrollHeight - nav.clientHeight - 4);
    };
    const resized = new ResizeObserver(follow);
    resized.observe(list);
    resized.observe(nav);
    follow();
    return () => resized.disconnect();
  }, [current]);

  // The main section each item belongs to.
  const partOf = (index: number) => items.findLastIndex((item, at) => at <= index && item.level <= 2);
  const closed = items.map((item, index) => item.level > 2 && partOf(index) !== partOf(current));
  const lastOpen = closed.lastIndexOf(false);
  // A lamp for each section: lit once you have reached it.
  const list = (
    <ol>
      {items.map((item, index) => (
        <li key={item.id} className={`toc-${item.level}`} data-read={index < current || undefined} data-closed={closed[index] || undefined} data-last={index === lastOpen || undefined}>
          <a href={`#${item.id}`} aria-current={index === current ? "location" : undefined}>{item.text}</a>
        </li>
      ))}
    </ol>
  );
  return (
    <>
      <nav className="post-toc post-toc--desktop" aria-label="On this page" ref={trail}>
        <p>On this page</p>
        {list}
      </nav>
      <details className="post-toc post-toc--mobile">
        <summary>On this page</summary>
        {list}
      </details>
    </>
  );
}

/** "#" beside a heading: copies a link to that section. */
export function HeadingAnchor({ id }: { id: string }) {
  const [result, copy] = useCopy();
  return (
    <a
      className="heading-anchor"
      href={`#${id}`}
      aria-label="Copy a link to this section"
      // If copying fails, the link still jumps to the section.
      onClick={() => void copy(`${window.location.origin}${window.location.pathname}#${id}`)}
    >
      {result === "copied" ? <Check size={16} aria-hidden="true" /> : "#"}
    </a>
  );
}

/** A code block with a Copy button. The highlighted HTML comes from the server. */
export function CodeBlock({ html, language }: { html: string; language: string }) {
  const [result, copy] = useCopy();
  return (
    <div className="code-block">
      <div className="code-block-bar">
        <span>{language}</span>
        <button
          type="button"
          onClick={(event) => void copy(event.currentTarget.closest(".code-block")?.querySelector("pre")?.textContent ?? "")}
        >
          {result === "copied" ? <><Check size={14} aria-hidden="true" /> Copied</> : result === "failed" ? "Couldn’t copy" : <><Copy size={14} aria-hidden="true" /> Copy</>}
        </button>
      </div>
      <div dangerouslySetInnerHTML={{ __html: html }} />
    </div>
  );
}

type FullImage = { src: string; alt: string; width: number; height: number; caption: string };

/** An image in a post. Clicking it opens the full file over the page. */
export function ZoomImage({ children, ...image }: FullImage & { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="zoom-button" aria-haspopup="dialog" aria-label={`${image.alt || "Image"}. View full size`} onClick={() => setOpen(true)}>{children}</button>
      {open && createPortal(<Lightbox {...image} onClose={() => setOpen(false)} />, document.body)}
    </>
  );
}

function Lightbox({ src, alt, width, height, caption, onClose }: FullImage & { onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const picture = useRef<HTMLImageElement>(null);
  // Where the image was clicked, as a share of its size, so zooming in goes to that spot.
  const [spot, setSpot] = useState<{ x: number; y: number } | null>(null);
  const larger = width > window.innerWidth || height > window.innerHeight;

  useEffect(() => dialog.current?.showModal(), []);
  useLayoutEffect(() => {
    if (!spot || !dialog.current || !picture.current) return;
    const { offsetLeft, offsetTop, offsetWidth, offsetHeight } = picture.current;
    dialog.current.scrollTo(offsetLeft + offsetWidth * spot.x - window.innerWidth / 2, offsetTop + offsetHeight * spot.y - window.innerHeight / 2);
  }, [spot]);

  function zoom(event: MouseEvent) {
    if (!larger) return dialog.current?.close();
    const box = event.currentTarget.getBoundingClientRect();
    setSpot(spot ? null : { x: (event.clientX - box.left) / box.width, y: (event.clientY - box.top) / box.height });
  }

  return (
    <dialog
      ref={dialog}
      className={`lightbox${spot ? " lightbox--actual" : ""}`}
      aria-label={alt || "Image"}
      onClose={onClose}
      onClick={(event) => { if (event.target === event.currentTarget) dialog.current?.close(); }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- the original file, loaded only when opened */}
      <img ref={picture} src={src} alt={alt} width={width} height={height} onClick={zoom} />
      {caption && !spot && <p>{caption}</p>}
      <div className="lightbox-bar">
        {larger && <button type="button" onClick={() => setSpot(spot ? null : { x: 0.5, y: 0.5 })}>{spot ? "Fit to screen" : "Actual size"}</button>}
        <button type="button" aria-label="Close" onClick={() => dialog.current?.close()}><X size={18} aria-hidden="true" /></button>
      </div>
    </dialog>
  );
}

/** Share links: plain links, no tracking scripts. */
export function ShareLinks({ url, title }: { url: string; title: string }) {
  const [result, copy] = useCopy();
  const encoded = encodeURIComponent(url);
  const text = encodeURIComponent(title);
  const link = (href: string, label: string, children: ReactNode) => (
    <a href={href} target="_blank" rel="noopener noreferrer" aria-label={`Share on ${label}`}>{children}</a>
  );
  return (
    <div className="share-links" aria-label="Share this post">
      <span className="author-label">Share</span>
      {link(`https://www.linkedin.com/sharing/share-offsite/?url=${encoded}`, "LinkedIn", "LinkedIn")}
      {link(`https://x.com/intent/post?url=${encoded}&text=${text}`, "X", "X")}
      {link(`https://wa.me/?text=${text}%20${encoded}`, "WhatsApp", "WhatsApp")}
      <button type="button" onClick={() => void copy(url)}>
        {result === "copied" ? <><Check size={14} aria-hidden="true" /> Copied</> : result === "failed" ? "Couldn’t copy" : <><Link2 size={14} aria-hidden="true" /> Copy link</>}
      </button>
    </div>
  );
}
