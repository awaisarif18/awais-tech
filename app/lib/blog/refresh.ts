import { randomUUID } from "node:crypto";
import { postPages } from "../../content/post-pages";

/** Prebuilt pages that list blog posts. */
export const pagesWithPosts = ["/", ...postPages.map((page) => page.path)];

const globalForRefresh = globalThis as unknown as { refreshToken?: string };

/** Known only inside this server process, so nobody else can trigger a refresh. */
export function refreshToken() {
  globalForRefresh.refreshToken ??= randomUUID();
  return globalForRefresh.refreshToken;
}

/**
 * Pages are built without the database, so they lack blog posts when the server starts.
 * Mark them outdated and visit each once, so no reader or search engine gets that version.
 */
export async function refreshPrebuiltPages() {
  const origin = `http://127.0.0.1:${process.env.PORT ?? 3000}`;
  try {
    const response = await fetch(`${origin}/api/refresh-pages`, { method: "POST", headers: { "x-refresh-token": refreshToken() } });
    if (!response.ok) throw new Error(`refresh route answered ${response.status}`);
    for (const path of pagesWithPosts) await (await fetch(origin + path)).arrayBuffer();
  } catch (error) {
    console.error("Couldn't refresh the prebuilt pages", error);
  }
}
