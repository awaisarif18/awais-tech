import "server-only";
import { siteUrl } from "../../content/seo";

/** Tells Bing, Yandex and other IndexNow engines about a new or changed URL. Google doesn't use IndexNow. */
export function indexNowKey() {
  const key = process.env.INDEXNOW_KEY ?? "";
  return /^[a-zA-Z0-9-]{8,128}$/.test(key) ? key : null;
}

/** Pings only in production with a key set. Returns whether the ping was accepted. */
export function canPingIndexNow() {
  return Boolean(indexNowKey()) && process.env.NODE_ENV === "production";
}

export async function pingIndexNow(urls: string[]) {
  const key = indexNowKey();
  if (!key || !canPingIndexNow() || !urls.length) return false;
  try {
    const response = await fetch(process.env.INDEXNOW_ENDPOINT || "https://api.indexnow.org/indexnow", {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify({ host: new URL(siteUrl).host, key, keyLocation: `${siteUrl}/indexnow.txt`, urlList: urls }),
      signal: AbortSignal.timeout(8000),
    });
    return response.ok;
  } catch {
    // Search engines will still find the post through the sitemap.
    return false;
  }
}
