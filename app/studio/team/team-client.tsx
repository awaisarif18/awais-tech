"use client";

import { useActionState, useState, useTransition } from "react";
import {
  inviteAction, resetLinkAction, resetTwoFactorAction, revokeInviteAction, setRoleAction, signOutEverywhereAction, suspendAction, type TeamResult,
} from "./actions";

const roleHelp = {
  writer: "Writes and submits posts for review. Can’t publish.",
  editor: "Edits anyone’s posts, reviews and publishes.",
  admin: "Everything, including this Team page.",
};

export function CopyLink({ url, label, email, emailed }: { url: string; label: string; email?: string; emailed?: boolean }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="studio-alert studio-alert--ok team-link" role="status">
      <p>{label} {emailed ? `It was emailed to ${email}. You can also copy it:` : "It wasn’t emailed, so send it to them yourself:"}</p>
      <div className="team-link-row">
        <input type="text" value={url} readOnly aria-label="One-time link" onFocus={(event) => event.target.select()} />
        <button
          type="button"
          className="studio-button"
          onClick={async () => {
            await navigator.clipboard.writeText(url);
            setCopied(true);
          }}
        >
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <small>This link is shown once. Anyone with it can use it.</small>
    </div>
  );
}

export function InviteForm() {
  const [state, action, pending] = useActionState<TeamResult | null, FormData>(inviteAction, null);
  const [role, setRole] = useState<keyof typeof roleHelp>("writer");
  return (
    <form action={action} className="studio-card">
      <h2>Invite someone</h2>
      <div className="team-invite-grid">
        <label className="studio-field"><span>Name</span><input type="text" name="name" maxLength={80} required /></label>
        <label className="studio-field"><span>Email</span><input type="email" name="email" required /></label>
        <label className="studio-field">
          <span>Role</span>
          <select name="role" value={role} onChange={(event) => setRole(event.target.value as keyof typeof roleHelp)}>
            <option value="writer">Writer</option>
            <option value="editor">Editor</option>
            <option value="admin">Admin</option>
          </select>
        </label>
      </div>
      <small className="studio-hint">{roleHelp[role]} The link expires in 7 days.</small>
      {state && !state.ok && <p className="studio-alert studio-alert--error" role="alert">{state.error}</p>}
      {state?.ok && state.url && <CopyLink url={state.url} email={state.email} emailed={state.emailed} label="Invite created." />}
      <div><button className="studio-button studio-button--primary" disabled={pending}>{pending ? "Creating…" : "Send invite"}</button></div>
    </form>
  );
}

type Member = { id: string; name: string; email: string; role: string; banned: boolean; twoFactorEnabled: boolean; isOwner: boolean; isSelf: boolean };

export function MemberActions({ member }: { member: Member }) {
  const [busy, startTransition] = useTransition();
  const [result, setResult] = useState<TeamResult | null>(null);
  const run = (work: () => Promise<TeamResult>, confirmText?: string) => {
    if (confirmText && !window.confirm(confirmText)) return;
    startTransition(async () => setResult(await work()));
  };
  const locked = member.isSelf || member.isOwner;

  return (
    <div className="team-actions">
      {!locked && (
        <label className="studio-field team-role">
          <span className="visually-hidden">Role for {member.name}</span>
          <select value={member.role} disabled={busy} onChange={(event) => run(() => setRoleAction(member.id, event.target.value))}>
            <option value="writer">Writer</option>
            <option value="editor">Editor</option>
            <option value="admin">Admin</option>
          </select>
        </label>
      )}
      <details className="team-menu">
        <summary className="studio-button studio-button--ghost">Manage</summary>
        <div className="team-menu-items">
          {(!member.isOwner || member.isSelf) && (
            <button type="button" className="studio-button" disabled={busy} onClick={() => run(() => resetLinkAction(member.id))}>Make password reset link</button>
          )}
          {!locked && (
            <>
              <button type="button" className="studio-button" disabled={busy} onClick={() => run(() => signOutEverywhereAction(member.id))}>Sign out everywhere</button>
              {member.twoFactorEnabled && (
                <button type="button" className="studio-button" disabled={busy} onClick={() => run(() => resetTwoFactorAction(member.id), `Turn off 2FA for ${member.name}? They’ll set it up again at their next sign-in.`)}>Reset 2FA</button>
              )}
              <button
                type="button"
                className={`studio-button${member.banned ? "" : " studio-button--danger"}`}
                disabled={busy}
                onClick={() => run(() => suspendAction(member.id, !member.banned), member.banned ? undefined : `Suspend ${member.name}? They’re signed out at once and can’t sign in until you restore them.`)}
              >
                {member.banned ? "Restore access" : "Suspend"}
              </button>
            </>
          )}
        </div>
      </details>
      {result && !result.ok && <p className="studio-alert studio-alert--error" role="alert">{result.error}</p>}
      {result?.ok && result.url && <CopyLink url={result.url} email={result.email} emailed={result.emailed} label="Reset link created (valid 24 hours)." />}
    </div>
  );
}

export function RevokeInvite({ id }: { id: string }) {
  const [busy, startTransition] = useTransition();
  return (
    <button type="button" className="studio-button studio-button--ghost" disabled={busy} onClick={() => startTransition(async () => void (await revokeInviteAction(id)))}>
      Revoke
    </button>
  );
}
