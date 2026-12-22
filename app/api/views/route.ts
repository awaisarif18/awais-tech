import { getSessionCookie } from "better-auth/cookies";
import type { NextRequest } from "next/server";
import { recordView } from "../../lib/blog/views";
import { hourlyLimit } from "../../lib/rate-limit";

const allowed = hourlyLimit(60);
const bots = /bot|crawl|spider|slurp|preview|headless|lighthouse|monitor/i;

/**
 * Counts one view of a post. The page only calls this for visitors who allowed analytics.
 * Nothing about the visitor is stored. The team's own visits and robots aren't counted.
 */
export async function POST(request: NextRequest) {
  const done = new Response(null, { status: 204 });
  const site = request.headers.get("sec-fetch-site");
  if ((site && site !== "same-origin") || bots.test(request.headers.get("user-agent") ?? "bot")) return done;
  if (getSessionCookie(request) || !allowed(request)) return done;
  const body = await request.json().catch(() => null) as { slug?: unknown } | null;
  if (typeof body?.slug === "string" && body.slug.length <= 100) recordView(body.slug);
  return done;
}
