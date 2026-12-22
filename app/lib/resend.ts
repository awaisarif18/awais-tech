import "server-only";

/* A small client for Resend's HTTP API. No SDK: the site needs about a dozen calls. */

export class ResendError extends Error {
  /** status 0 means no clear answer came back (timeout, dropped connection), so the call may have worked. */
  constructor(message: string, readonly status: number) {
    super(message);
  }
  get unclear() {
    return this.status === 0 || this.status >= 500;
  }
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export async function resend<T = unknown>(method: "GET" | "POST" | "PATCH" | "DELETE", path: string, body?: object): Promise<T> {
  for (let attempt = 1; ; attempt += 1) {
    let response: Response;
    let text: string;
    try {
      response = await fetch(`${process.env.RESEND_API_URL || "https://api.resend.com"}${path}`, {
        method,
        headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, ...(body ? { "Content-Type": "application/json" } : {}) },
        body: body && JSON.stringify(body),
        signal: AbortSignal.timeout(10_000),
      });
      text = await response.text();
    } catch (error) {
      throw new ResendError(error instanceof Error && error.name === "TimeoutError" ? "Resend took too long to answer." : "Couldn’t reach Resend.", 0);
    }
    // Resend allows 10 requests a second. A refused request did nothing, so it's safe to repeat.
    if (response.status === 429 && attempt < 5 && !/quota/.test(text)) {
      await wait(Math.min(5, Number(response.headers.get("retry-after")) || 1) * 1000);
      continue;
    }
    const data = parse(text);
    if (!response.ok) {
      const message = typeof data?.message === "string" ? data.message : `Resend answered ${response.status}.`;
      throw new ResendError(message, response.status);
    }
    return data as T;
  }
}

function parse(text: string) {
  try {
    return JSON.parse(text) as Record<string, unknown>;
  } catch {
    return null;
  }
}

/** Every item of a list endpoint, 100 at a time. */
export async function resendList<T extends { id: string }>(path: string, maxPages = 50): Promise<T[]> {
  const items: T[] = [];
  let after = "";
  for (let page = 0; page < maxPages; page += 1) {
    const query = `${path.includes("?") ? "&" : "?"}limit=100${after && `&after=${encodeURIComponent(after)}`}`;
    const result = await resend<{ data: T[]; has_more?: boolean }>("GET", path + query);
    items.push(...result.data);
    if (!result.has_more || !result.data.length) return items;
    after = result.data.at(-1)!.id;
  }
  // A partial list would make people look missing, so never return one.
  throw new ResendError("The list in Resend is longer than expected.", 400);
}
