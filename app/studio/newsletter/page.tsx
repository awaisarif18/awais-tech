import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { listSubscribers, newsletterEnabled, subscriberCounts } from "../../lib/newsletter";
import { listSends } from "../../lib/newsletter-send";
import { broadcastsEnabled } from "../../lib/newsletter-sync";
import { can, requireStudioUser } from "../../lib/studio/session";
import { StudioShell } from "../studio-shell";
import { SendsTable, SyncButton } from "./newsletter-client";
import { SubscribersTable } from "./subscribers-table";

export const metadata: Metadata = { title: "Newsletter" };

export default async function NewsletterPage() {
  const user = await requireStudioUser();
  if (!can.manageUsers(user)) redirect("/studio");
  const counts = subscriberCounts();
  const rows = listSubscribers().map((row) => ({
    id: row.id, email: row.email, status: row.status, reason: row.reason, source: row.source, createdAt: row.createdAt.toISOString(), confirmedAt: row.confirmedAt?.toISOString() ?? null,
  }));

  return (
    <StudioShell user={user} section="newsletter">
      <main className="studio-main" id="main">
        <div className="studio-head">
          <div>
            <h1>Newsletter</h1>
            <p>{counts.active} active · {counts.pending} waiting for confirmation · {counts.unsubscribed} unsubscribed</p>
          </div>
          <div className="studio-toolbar-row">
            <a className="studio-button" href="/studio/newsletter/export" download>Export CSV</a>
            {broadcastsEnabled() && <SyncButton />}
          </div>
        </div>
        {!newsletterEnabled() && (
          <p className="studio-alert studio-alert--error" style={{ marginBlockEnd: "1rem" }}>
            Email isn’t set up on this server yet, so the signup form is hidden. Add your Resend key with
            {" "}<code>sudo /usr/local/sbin/awais-tech-email-credentials</code> on the VM.
          </p>
        )}
        {newsletterEnabled() && !broadcastsEnabled() && (
          <p className="studio-alert studio-alert--error" style={{ marginBlockEnd: "1rem" }}>
            Signups work, but sending isn’t set up yet. It needs a Resend key with Full access: run
            {" "}<code>sudo /usr/local/sbin/awais-tech-email-credentials</code> on the VM.
          </p>
        )}
        {broadcastsEnabled() && !process.env.RESEND_WEBHOOK_SECRET && (
          <p className="studio-alert studio-alert--error" style={{ marginBlockEnd: "1rem" }}>
            The Resend webhook isn’t set up, so unsubscribes from newsletters only show here after a sync. Sending always syncs first.
          </p>
        )}
        <div style={{ display: "grid", gap: "1rem" }}>
          <h2>Sent newsletters</h2>
          <SendsTable sends={listSends()} />
          <h2 style={{ marginBlockStart: "1rem" }}>Subscribers</h2>
          <p className="studio-hint">People join from the form at the end of every post and confirm by email. Only confirmed (active) subscribers get newsletters.</p>
          <SubscribersTable rows={rows} />
        </div>
      </main>
    </StudioShell>
  );
}
