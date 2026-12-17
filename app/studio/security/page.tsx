import type { Metadata } from "next";
import { needsTwoFactor, requireStudioUser } from "../../lib/studio/session";
import { StudioShell } from "../studio-shell";
import { PasswordForm, TwoFactorPanel } from "./security-forms";

export const metadata: Metadata = { title: "Security" };

export default async function SecurityPage() {
  const user = await requireStudioUser({ allowWithoutTwoFactor: true });
  return (
    <StudioShell user={user} section="security">
      <main className="studio-main" id="main" style={{ maxInlineSize: 720 }}>
        <div className="studio-head">
          <div>
            <h1>Security</h1>
            <p>Signed in as {user.email}</p>
          </div>
        </div>
        {needsTwoFactor(user) && (
          <p className="studio-alert studio-alert--error" style={{ marginBlockEnd: "1rem" }}>
            Your role needs two-factor authentication. Turn it on to use the studio.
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
