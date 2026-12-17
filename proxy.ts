import { getSessionCookie } from "better-auth/cookies";
import { NextResponse, type NextRequest } from "next/server";

const publicStudioPaths = new Set(["/studio/login", "/studio/setup"]);
/** One-time links: open without a session, and the token must never leak in a Referer header. */
const linkPaths = /^\/studio\/(invite|reset)\/[^/]+$/;

/**
 * Optimistic check only: it looks for a session cookie and sends visitors
 * without one to the login page. Every page, action and route still
 * validates the session against the database.
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isLink = linkPaths.test(pathname);
  const response = publicStudioPaths.has(pathname) || isLink || getSessionCookie(request)
    ? NextResponse.next()
    : NextResponse.redirect(new URL("/studio/login", request.url));
  if (isLink) response.headers.set("Referrer-Policy", "no-referrer");
  response.headers.set("X-Robots-Tag", "noindex, nofollow");
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}

export const config = {
  matcher: ["/studio", "/studio/:path*"],
};
