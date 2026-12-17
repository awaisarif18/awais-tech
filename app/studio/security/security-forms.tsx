"use client";

import { useRouter } from "next/navigation";
import QRCode from "qrcode";
import { useState, type FormEvent } from "react";
import { authClient } from "../../lib/studio/auth-client";

export function TwoFactorPanel({ enabled }: { enabled: boolean }) {
  const router = useRouter();
  const [qr, setQr] = useState("");
  const [secret, setSecret] = useState("");
  const [codes, setCodes] = useState<string[]>([]);
  const [message, setMessage] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function start(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const password = String(new FormData(event.currentTarget).get("password"));
    setBusy(true);
    setMessage(null);
    const { data, error } = await authClient.twoFactor.enable({ password });
    setBusy(false);
    if (error || !data || !("totpURI" in data)) return setMessage({ kind: "error", text: "Your password is incorrect." });
    setQr(await QRCode.toDataURL(data.totpURI, { margin: 0, width: 180 }));
    setSecret(new URL(data.totpURI).searchParams.get("secret") ?? "");
    setCodes(data.backupCodes);
  }

  async function confirm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const code = String(new FormData(event.currentTarget).get("code")).replace(/\s/g, "");
    setBusy(true);
    const { error } = await authClient.twoFactor.verifyTotp({ code });
    setBusy(false);
    if (error) return setMessage({ kind: "error", text: "That code didn’t work. Check the time on your phone and try the newest code." });
    setQr("");
    setMessage({ kind: "ok", text: "Two-factor authentication is on." });
    router.refresh();
  }

  async function disable(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const password = String(new FormData(event.currentTarget).get("password"));
    setBusy(true);
    const { error } = await authClient.twoFactor.disable({ password });
    setBusy(false);
    if (error) return setMessage({ kind: "error", text: "Your password is incorrect." });
    setMessage({ kind: "ok", text: "Two-factor authentication is off." });
    router.refresh();
  }

  return (
    <section className="studio-card" aria-labelledby="twofa-title">
      <h2 id="twofa-title">Two-factor authentication {enabled && <span className="studio-badge studio-badge--published">On</span>}</h2>
      {message && <p className={`studio-alert studio-alert--${message.kind}`} role="status">{message.text}</p>}

      {!enabled && !qr && (
        <form onSubmit={start} className="studio-card" style={{ padding: 0, border: 0 }}>
          <p className="studio-hint">Use an authenticator app such as Google Authenticator, Microsoft Authenticator or 1Password.</p>
          <label className="studio-field">
            <span>Confirm your password</span>
            <input type="password" name="password" autoComplete="current-password" required />
          </label>
          <button className="studio-button studio-button--primary" disabled={busy}>Set up two-factor</button>
        </form>
      )}

      {qr && (
        <form onSubmit={confirm} className="studio-card" style={{ padding: 0, border: 0 }}>
          <p>1. Scan this code with your authenticator app.</p>
          {/* eslint-disable-next-line @next/next/no-img-element -- generated data URL */}
          <img className="studio-qr" src={qr} alt="QR code for your authenticator app" />
          <p className="studio-hint">Can’t scan it? Enter this key: <code>{secret}</code></p>
          <p>2. Save these backup codes somewhere safe. Each one works once if you lose your phone.</p>
          <div className="studio-codes">{codes.map((code) => <span key={code}>{code}</span>)}</div>
          <label className="studio-field">
            <span>3. Enter the 6-digit code from the app</span>
            <input type="text" name="code" inputMode="numeric" autoComplete="one-time-code" required />
          </label>
          <button className="studio-button studio-button--primary" disabled={busy}>Turn on</button>
        </form>
      )}

      {enabled && (
        <form onSubmit={disable} className="studio-toolbar-row">
          <input type="password" name="password" placeholder="Password" autoComplete="current-password" required style={{ maxInlineSize: 260 }} />
          <button className="studio-button studio-button--danger" disabled={busy}>Turn off</button>
        </form>
      )}
    </section>
  );
}

export function PasswordForm() {
  const [message, setMessage] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const newPassword = String(form.get("new"));
    if (newPassword.length < 12) return setMessage({ kind: "error", text: "Use at least 12 characters." });
    setBusy(true);
    const { error } = await authClient.changePassword({
      currentPassword: String(form.get("current")),
      newPassword,
      revokeOtherSessions: true,
    });
    setBusy(false);
    if (error) return setMessage({ kind: "error", text: "Your current password is incorrect." });
    formElement.reset();
    setMessage({ kind: "ok", text: "Password changed. Other devices were signed out." });
  }

  return (
    <form className="studio-card" onSubmit={submit} aria-labelledby="password-title">
      <h2 id="password-title">Change password</h2>
      {message && <p className={`studio-alert studio-alert--${message.kind}`} role="status">{message.text}</p>}
      <label className="studio-field">
        <span>Current password</span>
        <input type="password" name="current" autoComplete="current-password" required />
      </label>
      <label className="studio-field">
        <span>New password</span>
        <input type="password" name="new" autoComplete="new-password" minLength={12} required />
      </label>
      <button className="studio-button" disabled={busy}>Change password</button>
    </form>
  );
}
