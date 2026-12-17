import { NewsletterError, subscribe } from "../../lib/newsletter";

/** Five signups per address per hour stops simple abuse without a CAPTCHA. */
const attempts = new Map<string, { count: number; resetAt: number }>();
const windowMs = 60 * 60 * 1000;

function allowed(ip: string) {
  const now = Date.now();
  const entry = attempts.get(ip);
  if (!entry || entry.resetAt < now) {
    if (attempts.size > 5000) attempts.clear();
    attempts.set(ip, { count: 1, resetAt: now + windowMs });
    return true;
  }
  entry.count += 1;
  return entry.count <= 5;
}

const done = () => Response.json({ ok: true, message: "Check your inbox for a confirmation link." });

export async function POST(request: Request) {
  const body = await request.json().catch(() => null) as { email?: unknown; source?: unknown; company?: unknown } | null;
  if (!body) return Response.json({ error: "Enter your email." }, { status: 400 });
  // A hidden field that people never see. Bots fill it in; pretend it worked.
  if (typeof body.company === "string" && body.company.trim()) return done();
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (!allowed(ip)) return Response.json({ error: "Too many attempts. Try again in an hour." }, { status: 429 });
  try {
    await subscribe(String(body.email ?? ""), typeof body.source === "string" ? body.source : "");
    return done();
  } catch (error) {
    if (error instanceof NewsletterError) return Response.json({ error: error.message }, { status: 400 });
    console.error("Newsletter signup failed", error);
    return Response.json({ error: "Something went wrong. Try again in a minute." }, { status: 500 });
  }
}
