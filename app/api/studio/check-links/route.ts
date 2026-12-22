import { checkLink } from "../../../lib/studio/links";
import { getStudioUser, needsTwoFactor } from "../../../lib/studio/session";

const maxLinks = 10;

/** Checks a few links at a time. A route, not an action: actions run one by one, so a slow site would hold up autosave. */
export async function POST(request: Request) {
  const user = await getStudioUser();
  if (!user || needsTwoFactor(user)) return Response.json({ error: "You were signed out. Sign in again." }, { status: 401 });
  const body = await request.json().catch(() => null) as { links?: unknown } | null;
  const links = Array.isArray(body?.links) ? body.links.filter((link): link is string => typeof link === "string" && link.length <= 2000).slice(0, maxLinks) : [];
  return Response.json({ results: await Promise.all(links.map(checkLink)) });
}
