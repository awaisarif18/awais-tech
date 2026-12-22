"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { ContentStats } from "../../../lib/blog/content";
import { downloadWidth } from "../../../lib/blog/image-size";
import type { SeoCheck } from "../../../lib/blog/seo";

const kilobyte = 1024;
const limits = { cover: 200 * kilobyte, image: 300 * kilobyte, total: 1500 * kilobyte, videos: 3 };
const size = (bytes: number) => (bytes < 1000 * kilobyte ? `${Math.max(1, Math.round(bytes / kilobyte))} KB` : `${(bytes / kilobyte / kilobyte).toFixed(1)} MB`);

/**
 * Downloads each image the way a reader's browser does, one at a time, and adds up what the page costs.
 * The uploaded file's size says little, because readers get a smaller copy.
 * `checks` is null until everything is measured.
 */
export function useSpeedChecks(stats: ContentStats, coverUrl: string | null): SeoCheck[] | null {
  const [weights, setWeights] = useState<Record<string, number | null>>({});
  const measured = useRef(weights);
  const images = stats.images.filter((image) => image.src);
  const address = (src: string, width: number) => `/_next/image?url=${encodeURIComponent(src)}&w=${width}&q=75`;
  const body = images.map((image) => ({ alt: image.alt, url: address(image.src, downloadWidth[image.size ?? "normal"]) }));
  const cover = coverUrl ? address(coverUrl, downloadWidth.wide) : null;
  const wanted = [...new Set([...(cover ? [cover] : []), ...body.map((image) => image.url)])].join("\n");

  useEffect(() => {
    let stopped = false;
    const timer = window.setTimeout(async () => {
      for (const url of wanted.split("\n")) {
        if (stopped) return;
        if (!url || url in measured.current) continue;
        const bytes = await fetch(url).then(async (response) => (response.ok ? (await response.blob()).size : null)).catch(() => null);
        measured.current = { ...measured.current, [url]: bytes };
        setWeights(measured.current);
      }
    }, 1500);
    return () => {
      stopped = true;
      window.clearTimeout(timer);
    };
  }, [wanted]);

  return useMemo(() => {
    const urls = wanted ? wanted.split("\n") : [];
    if (urls.some((url) => !(url in weights))) return null;
    const checks: SeoCheck[] = [];
    const add = (id: string, label: string, good: boolean, detail: string) => checks.push({ id, label, status: good ? "pass" : "warn", blocking: false, detail });
    const smaller = "A tighter crop or a simpler picture downloads faster.";
    const coverBytes = cover ? weights[cover] : null;
    if (coverBytes) add("speed-cover", `The cover downloads as ${size(coverBytes)}`, coverBytes <= limits.cover, `Readers wait for it before anything else. Aim for under ${size(limits.cover)}. ${smaller}`);
    for (const [index, image] of body.entries()) {
      const bytes = weights[image.url];
      if (bytes && bytes > limits.image) add(`speed-image-${index}`, `“${image.alt.slice(0, 60) || `Image ${index + 1}`}” downloads as ${size(bytes)}`, false, `Aim for under ${size(limits.image)}. ${smaller}`);
    }
    const total = urls.reduce((sum, url) => sum + (weights[url] ?? 0), 0);
    if (total) add("speed-total", `All images together: ${size(total)}`, total <= limits.total, `Over ${size(limits.total)} feels slow on a phone. Images further down only load when a reader gets near them.`);
    if (stats.videos) add("speed-videos", `${stats.videos} ${stats.videos === 1 ? "video" : "videos"}`, stats.videos <= limits.videos, "Each one loads YouTube’s player as the reader reaches it. Consider linking to some instead.");
    if (urls.some((url) => weights[url] === null)) add("speed-unknown", "Some images couldn’t be measured", false, "Reload the page to try again.");
    return checks;
    // `cover` and `body` follow from `wanted` and the alt texts.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wanted, weights, stats]);
}
