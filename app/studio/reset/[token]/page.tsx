import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { findLink } from "../../../lib/studio/team";
import { ResetForm } from "../../link-forms";

export const metadata: Metadata = { title: "Set a new password", referrer: "no-referrer" };

export default async function ResetPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const link = findLink("reset", token);
  if (!link) notFound();
  return (
    <main className="studio-main studio-main--narrow" id="main">
      <div className="studio-card">
        <h1>Set a new password</h1>
        <p className="studio-hint">For {link.email}. This signs you out everywhere else.</p>
        <ResetForm token={token} email={link.email} />
      </div>
    </main>
  );
}
