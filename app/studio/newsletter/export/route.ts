import { listSubscribers } from "../../../lib/newsletter";
import { logAudit } from "../../../lib/studio/audit";
import { can, getStudioUser, needsTwoFactor } from "../../../lib/studio/session";

const cell = (value: string) => (/[",\n]/.test(value) ? `"${value.replace(/"/g, "\"\"")}"` : value);

/** The whole list as CSV, to move it to another service or keep a copy. Admins only. */
export async function GET() {
  const user = await getStudioUser();
  if (!user || needsTwoFactor(user) || !can.manageUsers(user)) return new Response("Not allowed", { status: 403 });
  const rows = listSubscribers();
  const lines = [
    "email,status,source,signed_up,confirmed,unsubscribed",
    ...rows.map((row) => [row.email, row.status, row.source, row.createdAt.toISOString(), row.confirmedAt?.toISOString() ?? "", row.unsubscribedAt?.toISOString() ?? ""].map(cell).join(",")),
  ];
  logAudit(user.id, "newsletter.export", `${rows.length} rows`);
  return new Response(`${lines.join("\n")}\n`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="newsletter-${new Date().toISOString().slice(0, 10)}.csv"`,
      "Cache-Control": "private, no-store",
    },
  });
}
