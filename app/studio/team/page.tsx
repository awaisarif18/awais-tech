import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { can, requireStudioUser } from "../../lib/studio/session";
import { listTeam } from "../../lib/studio/team";
import { LocalTime } from "../local-time";
import { StudioShell } from "../studio-shell";
import { InviteForm, MemberActions, RevokeInvite } from "./team-client";

export const metadata: Metadata = { title: "Team" };

export default async function TeamPage() {
  const user = await requireStudioUser();
  if (!can.manageUsers(user)) redirect("/studio");
  const { members, pending } = listTeam();

  return (
    <StudioShell user={user} section="team">
      <main className="studio-main" id="main">
        <div className="studio-head">
          <div>
            <h1>Team</h1>
            <p>{members.length} {members.length === 1 ? "account" : "accounts"}. There’s no public sign-up: people join through an invite link.</p>
          </div>
          <Link className="studio-button" href="/studio/team/activity">Activity log</Link>
        </div>

        <div style={{ display: "grid", gap: "1.5rem" }}>
          <InviteForm />

          <div className="studio-card" style={{ padding: 0, overflowX: "auto" }}>
            <table className="studio-table">
              <thead>
                <tr><th>Person</th><th>Role</th><th>2FA</th><th>Last sign-in</th><th><span className="visually-hidden">Actions</span></th></tr>
              </thead>
              <tbody>
                {members.map((member) => (
                  <tr key={member.id}>
                    <td>
                      <strong>{member.name}</strong>
                      {member.isOwner && <> <span className="studio-badge">owner</span></>}
                      {member.banned && <> <span className="studio-badge studio-badge--review">suspended</span></>}
                      <div className="studio-hint">{member.email}</div>
                    </td>
                    <td><span className="studio-badge">{member.role ?? "writer"}</span></td>
                    <td>{member.twoFactorEnabled ? "On" : <span style={{ color: "var(--studio-warn)" }}>Not set up</span>}</td>
                    <td>{member.lastSignIn ? <LocalTime iso={new Date(member.lastSignIn).toISOString()} /> : <span className="studio-hint">Never</span>}</td>
                    <td>
                      <MemberActions
                        member={{
                          id: member.id, name: member.name, email: member.email, role: member.role ?? "writer", banned: Boolean(member.banned),
                          twoFactorEnabled: Boolean(member.twoFactorEnabled), isOwner: Boolean(member.isOwner), isSelf: member.id === user.id,
                        }}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {pending.length > 0 && (
            <div className="studio-card" style={{ padding: 0, overflowX: "auto" }}>
              <h2 style={{ padding: "1rem 1rem 0" }}>Pending invites</h2>
              <table className="studio-table">
                <thead><tr><th>Person</th><th>Role</th><th>Expires</th><th><span className="visually-hidden">Actions</span></th></tr></thead>
                <tbody>
                  {pending.map((invite) => (
                    <tr key={invite.id}>
                      <td><strong>{invite.name}</strong><div className="studio-hint">{invite.email}</div></td>
                      <td><span className="studio-badge">{invite.role}</span></td>
                      <td><LocalTime iso={invite.expiresAt.toISOString()} /></td>
                      <td><RevokeInvite id={invite.id} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="studio-hint" style={{ padding: "0 1rem 1rem" }}>Links are shown only when created. If one was lost, invite the same email again: the old link stops working.</p>
            </div>
          )}
        </div>
      </main>
    </StudioShell>
  );
}
