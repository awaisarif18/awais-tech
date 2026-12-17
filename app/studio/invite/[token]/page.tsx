import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { findLink } from "../../../lib/studio/team";
import { InviteForm } from "../../link-forms";

export const metadata: Metadata = { title: "Join the studio", referrer: "no-referrer" };

export default async function InvitePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const invite = findLink("invite", token);
  if (!invite) notFound();
  return (
    <main className="studio-main studio-main--narrow" id="main">
      <div className="studio-card">
        <h1>Join Awais Arif Studio</h1>
        <p className="studio-hint">You’ve been invited as {invite.role === "editor" ? "an editor" : invite.role === "admin" ? "an admin" : "a writer"}. Choose a password to create your account. Next you’ll set up two-factor authentication with an authenticator app.</p>
        <InviteForm token={token} email={invite.email} name={invite.name} />
      </div>
    </main>
  );
}
