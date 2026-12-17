/** Runs once when the server starts. Builds and the dev server skip it. */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  if (process.env.NEXT_PHASE === "phase-production-build" || process.env.NODE_ENV !== "production") return;
  const { startScheduledAnnouncements } = await import("./app/lib/blog/announce");
  startScheduledAnnouncements();
}
