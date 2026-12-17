"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { authClient } from "../../lib/studio/auth-client";

export function LoginForm() {
  const router = useRouter();
  const [step, setStep] = useState<"password" | "code">("password");
  const [useBackup, setUseBackup] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    const { data, error } = await authClient.signIn.email({
      email: String(form.get("email")),
      password: String(form.get("password")),
    });
    setBusy(false);
    if (error) {
      if (error.status === 429) return setError("Too many attempts. Wait a minute and try again.");
      if (error.code === "BANNED_USER") return setError("This account is suspended. Ask the studio admin to restore it.");
      return setError("Email or password is incorrect.");
    }
    if (data && "twoFactorRedirect" in data && data.twoFactorRedirect) return setStep("code");
    router.replace("/studio");
    router.refresh();
  }

  async function verify(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const code = String(form.get("code")).replace(/\s/g, "");
    setBusy(true);
    setError("");
    const { error } = useBackup
      ? await authClient.twoFactor.verifyBackupCode({ code })
      : await authClient.twoFactor.verifyTotp({ code, trustDevice: form.get("trust") === "on" });
    setBusy(false);
    if (error) return setError(error.status === 429 ? "Too many attempts. Wait a minute and try again." : "That code didn’t work. Try the newest one.");
    router.replace("/studio");
    router.refresh();
  }

  if (step === "code") {
    return (
      <form className="studio-card" style={{ padding: 0, border: 0 }} onSubmit={verify}>
        <label className="studio-field">
          <span>{useBackup ? "Backup code" : "Code from your authenticator app"}</span>
          <input type="text" name="code" inputMode={useBackup ? "text" : "numeric"} autoComplete="one-time-code" required autoFocus />
        </label>
        {!useBackup && (
          <label className="studio-hint" style={{ display: "flex", gap: "0.5rem" }}>
            <input type="checkbox" name="trust" /> Trust this device for 30 days
          </label>
        )}
        {error && <p className="studio-alert studio-alert--error" role="alert">{error}</p>}
        <button className="studio-button studio-button--primary" disabled={busy}>Verify</button>
        <button type="button" className="studio-button studio-button--ghost" onClick={() => { setUseBackup(!useBackup); setError(""); }}>
          {useBackup ? "Use authenticator code" : "Use a backup code"}
        </button>
      </form>
    );
  }

  return (
    <form className="studio-card" style={{ padding: 0, border: 0 }} onSubmit={signIn}>
      <label className="studio-field">
        <span>Email</span>
        <input type="email" name="email" autoComplete="username" required autoFocus />
      </label>
      <label className="studio-field">
        <span>Password</span>
        <input type="password" name="password" autoComplete="current-password" required />
      </label>
      {error && <p className="studio-alert studio-alert--error" role="alert">{error}</p>}
      <button className="studio-button studio-button--primary" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</button>
    </form>
  );
}
