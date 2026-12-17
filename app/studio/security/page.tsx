import type { Metadata } from "next";
import { needsTwoFactor, requireStudioUser } from "../../lib/studio/session";
import { StudioShell } from "../studio-shell";
import { PasswordForm, TwoFactorPanel } from "./security-forms";

export const metadata: Metadata = { title: "Security" };

export default async function SecurityPage({ searchParams }: { searchParams: Promise<{ welcome?: string }> }) {
  const user = await requireStudioUser({ allowWithoutTwoFactor: true });
  const { welcome } = await searchParams;
  return (
    <StudioShell user={user} section="security">
      <main className="studio-main" id="main" style={{ maxInlineSize: 720 }}>
        <div className="studio-head">
          <div>
            <h1>Security</h1>
            <p>Signed in as {user.email}</p>
          </div>
        </div>
        {welcome && <p className="studio-alert studio-alert--ok" style={{ marginBlockEnd: "1rem" }}>Welcome, {user.name}. Your account is ready. One more step: set up two-factor authentication.</p>}
        {needsTwoFactor(user) && (
          <p className="studio-alert studio-alert--error" style={{ marginBlockEnd: "1rem" }}>
            Every studio account needs two-factor authentication. Turn it on below to start using the studio.
          </p>
        )}
        <div style={{ display: "grid", gap: "1.5rem" }}>
          <TwoFactorPanel enabled={user.twoFactorEnabled} />
          <PasswordForm />
        </div>
      </main>
    </StudioShell>
  );
}
