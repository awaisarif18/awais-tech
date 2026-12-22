"use client";

import { Check, Copy, Link2 } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";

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

/** A thin bar at the top that fills as the article is read. */
export function ReadingProgress() {
  const [progress, setProgress] = useState(0);
  useEffect(() => {
    const update = () => {
      const article = document.querySelector("article");
      if (!article) return;
      const rect = article.getBoundingClientRect();
      const total = rect.height - window.innerHeight;
      setProgress(total > 0 ? Math.min(1, Math.max(0, -rect.top / total)) : 1);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);
  return <div className="reading-progress" style={{ transform: `scaleX(${progress})` }} aria-hidden="true" />;
}

type TocItem = { id: string; text: string; level: number };

/** Desktop: stays beside the text and highlights the section being read. Phones: collapsed. */
export function PostToc({ items }: { items: TocItem[] }) {
  const [active, setActive] = useState(items[0]?.id ?? "");
  useEffect(() => {
    const headings = items.map((item) => document.getElementById(item.id)).filter((element): element is HTMLElement => Boolean(element));
    const observer = new IntersectionObserver((entries) => {
      const visible = entries.filter((entry) => entry.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
      if (visible[0]) setActive(visible[0].target.id);
    }, { rootMargin: "-80px 0px -65% 0px" });
    headings.forEach((heading) => observer.observe(heading));
    return () => observer.disconnect();
  }, [items]);

  const list = (
    <ol>
      {items.map((item) => (
        <li key={item.id} className={`toc-${item.level}`}>
          <a href={`#${item.id}`} aria-current={active === item.id ? "location" : undefined}>{item.text}</a>
        </li>
      ))}
    </ol>
  );
  return (
    <>
      <nav className="post-toc post-toc--desktop" aria-label="On this page">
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
