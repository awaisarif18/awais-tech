import "server-only";
import { request as httpRequest } from "node:http";
import { request as httpsRequest } from "node:https";
import { eq } from "drizzle-orm";
import { isInternalLink } from "../blog/seo";
import { getDb } from "../db";
import { posts } from "../db/schema";
import { fixedLookup, safeLookup, UnsafeAddressError } from "./safe-fetch";

/** "unknown" means the other site wouldn't say, which is common for sites that block bots. */
export type LinkResult = { href: string; status: "ok" | "moved" | "broken" | "unknown"; note: string };

const timeout = 8_000;

export async function checkLink(href: string): Promise<LinkResult> {
  try {
    if (/^mailto:/i.test(href)) {
      const valid = /^mailto:[^\s@]+@[^\s@]+\.[^\s@?]+(\?.*)?$/i.test(href);
      return { href, status: valid ? "ok" : "broken", note: valid ? "" : "That isn’t a complete email address." };
    }
    if (isInternalLink(href)) return await checkOwnPage(href);
    const url = new URL(href);
    if (url.protocol !== "http:" && url.protocol !== "https:") return { href, status: "broken", note: "Use a full https:// link or a site path." };
    return await checkOutside(href, url);
  } catch (error) {
    if (error instanceof TypeError) return { href, status: "broken", note: "That isn’t a valid address." };
    return { href, status: "unknown", note: "The check didn’t finish. Open the link to be sure." };
  }
}

/** Asks this server for the page, without a login, so the answer is what a reader gets. */
async function checkOwnPage(href: string): Promise<LinkResult> {
  const url = new URL(href, "https://awaisarif.tech");
  const path = url.pathname + url.search;
  if (/^\/(studio|api|newsletter)(\/|$)/.test(url.pathname)) return { href, status: "broken", note: "Readers can’t open this address." };
  const response = await fetch(`http://127.0.0.1:${process.env.PORT ?? 3000}${path}`, { redirect: "manual", signal: AbortSignal.timeout(timeout) });
  if (response.status >= 300 && response.status < 400) {
    await response.body?.cancel();
    const target = new URL(response.headers.get("location") ?? "/", "https://awaisarif.tech");
    return { href, status: "moved", note: `It now sends readers to ${target.pathname}.` };
  }
  if (response.status === 404) {
    await response.body?.cancel();
    return { href, status: "broken", note: whyMissing(url.pathname) };
  }
  if (!response.ok) {
    await response.body?.cancel();
    return { href, status: "unknown", note: `The page answered with an error (${response.status}).` };
  }
  const section = decodeURIComponent(url.hash.slice(1));
  if (section && !(await response.text()).includes(`id="${section.replace(/&/g, "&amp;").replace(/"/g, "&quot;")}"`)) {
    return { href, status: "broken", note: `The page works, but it has no “#${section}” section.` };
  }
  if (!response.bodyUsed) await response.body?.cancel();
  return { href, status: "ok", note: "" };
}

function whyMissing(path: string) {
  const slug = path.match(/^\/blog\/([a-z0-9-]+)\/?$/)?.[1];
  const post = slug && getDb().select({ status: posts.status }).from(posts).where(eq(posts.slug, slug)).get();
  if (!post) return "There’s no page at this address.";
  return post.status === "archived" ? "That post is archived." : "That post isn’t live.";
}

/** Only reads the status line. The page itself is never downloaded. */
async function checkOutside(href: string, url: URL, redirects = 0): Promise<LinkResult> {
  const result = (status: LinkResult["status"], note = "") => ({ href, status, note });
  let resolved;
  try {
    resolved = await safeLookup(url.hostname);
  } catch (error) {
    if (error instanceof UnsafeAddressError) return result("broken", "That address isn’t on the public internet.");
    return (error as NodeJS.ErrnoException).code === "ENOTFOUND"
      ? result("broken", `There’s no website at ${url.hostname}.`)
      : result("unknown", "The address couldn’t be looked up right now.");
  }
  const answer = await new Promise<{ status: number; location?: string } | { error: string }>((resolve) => {
    const req = (url.protocol === "https:" ? httpsRequest : httpRequest)(url, {
      method: "GET",
      timeout,
      headers: { "User-Agent": "Mozilla/5.0 (compatible; AwaisArifStudio/1.0; +https://awaisarif.tech)", Accept: "text/html,*/*" },
      lookup: fixedLookup(resolved),
    }, (res) => {
      resolve({ status: res.statusCode ?? 0, location: res.headers.location });
      res.destroy();
    });
    // The idle timeout above restarts with every byte, so cap the whole wait too.
    const timer = setTimeout(() => req.destroy(Object.assign(new Error(), { code: "ETIMEDOUT" })), timeout);
    req.on("timeout", () => req.destroy(Object.assign(new Error(), { code: "ETIMEDOUT" })));
    req.on("error", (error: NodeJS.ErrnoException) => resolve({ error: error.code ?? "" }));
    req.on("close", () => clearTimeout(timer));
    req.end();
  });
  if ("error" in answer) {
    if (/CERT|SSL|TLS|SELF_SIGNED/.test(answer.error)) return result("broken", "Its security certificate isn’t valid, so browsers warn readers.");
    if (answer.error === "ECONNREFUSED") return result("broken", "The website refused the connection.");
    return result("unknown", answer.error === "ETIMEDOUT" ? "The website took too long to answer." : "The website didn’t answer properly.");
  }
  const { status, location } = answer;
  if (status >= 300 && status < 400 && location) {
    if (redirects >= 5) return result("broken", "It keeps redirecting.");
    const next = new URL(location, url);
    if (next.protocol !== "http:" && next.protocol !== "https:") return result("unknown", "It opens an app instead of a page.");
    return checkOutside(href, next, redirects + 1);
  }
  if (status === 404 || status === 410) return result("broken", "Page not found.");
  if (status >= 200 && status < 400) return result("ok");
  if (status >= 500 && status < 600) return result("unknown", `The website had an error (${status}).`);
  return result("unknown", "The website blocks automatic checks. Open the link to be sure.");
}
