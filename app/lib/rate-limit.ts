import "server-only";

const windowMs = 60 * 60 * 1000;

/** Allows each network address `max` requests an hour. Counted in memory only, never stored. */
export function hourlyLimit(max: number) {
  const attempts = new Map<string, { count: number; resetAt: number }>();
  return (request: Request) => {
    const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
    const now = Date.now();
    const entry = attempts.get(ip);
    if (!entry || entry.resetAt < now) {
      if (attempts.size > 5000) attempts.clear();
      attempts.set(ip, { count: 1, resetAt: now + windowMs });
      return true;
    }
    entry.count += 1;
    return entry.count <= max;
  };
}
