import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { can, requireStudioUser } from "../../../lib/studio/session";
import { listActivity, listTeam } from "../../../lib/studio/team";
import { LocalTime } from "../../local-time";
import { StudioShell } from "../../studio-shell";

export const metadata: Metadata = { title: "Activity" };

export default async function ActivityPage({ searchParams }: { searchParams: Promise<{ user?: string }> }) {
  const user = await requireStudioUser();
  if (!can.manageUsers(user)) redirect("/studio");
  const { user: filter } = await searchParams;
  const { members } = listTeam();
  const rows = listActivity({ userId: filter });

  return (
    <StudioShell user={user} section="team">
      <main className="studio-main" id="main">
        <div className="studio-head">
          <div>
            <h1>Activity</h1>
            <p>The latest 300 events: sign-ins, invites, role changes, publishing and deletes.</p>
          </div>
          <Link className="studio-button studio-button--ghost" href="/studio/team">← Team</Link>
        </div>
        <nav className="studio-toolbar-row" aria-label="Filter by person" style={{ marginBlockEnd: "1rem" }}>
          <Link className="studio-button studio-button--ghost" href="/studio/team/activity" aria-current={!filter ? "page" : undefined}>Everyone</Link>
          {members.map((member) => (
            <Link key={member.id} className="studio-button studio-button--ghost" href={`/studio/team/activity?user=${member.id}`} aria-current={filter === member.id ? "page" : undefined}>{member.name}</Link>
          ))}
        </nav>
        <div className="studio-card" style={{ padding: 0, overflowX: "auto" }}>
          <table className="studio-table">
            <thead><tr><th>When</th><th>Who</th><th>What</th><th>Details</th></tr></thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id}>
                  <td><LocalTime iso={row.at.toISOString()} /></td>
                  <td>{row.userName ?? <span className="studio-hint">Removed account</span>}</td>
                  <td><code>{row.action}</code></td>
                  <td className="studio-hint" style={{ wordBreak: "break-word" }}>{[row.target, row.detail].filter(Boolean).join(" · ")}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {rows.length === 0 && <p className="studio-empty">Nothing yet.</p>}
        </div>
      </main>
    </StudioShell>
  );
}
