"use client";

import { useActionState } from "react";
import { acceptInviteAction, acceptResetAction, type LinkFormState } from "./link-actions";

function PasswordFields() {
  return (
    <>
      <label className="studio-field">
        <span>Password</span>
        <input type="password" name="password" autoComplete="new-password" minLength={12} maxLength={128} required />
        <small>At least 12 characters. A password manager makes this easy.</small>
      </label>
      <label className="studio-field">
        <span>Confirm password</span>
        <input type="password" name="confirm" autoComplete="new-password" minLength={12} maxLength={128} required />
      </label>
    </>
  );
}

export function InviteForm({ token, email, name }: { token: string; email: string; name: string }) {
  const [state, action, pending] = useActionState<LinkFormState, FormData>(acceptInviteAction.bind(null, token), {});
  return (
    <form action={action} className="studio-card" style={{ padding: 0, border: 0 }}>
      <label className="studio-field">
        <span>Email</span>
        <input type="email" value={email} autoComplete="username" readOnly />
        <small>You’ll sign in with this email.</small>
      </label>
      <label className="studio-field">
        <span>Your name</span>
        <input type="text" name="name" defaultValue={name} autoComplete="name" maxLength={80} required />
      </label>
      <PasswordFields />
      {state.error && <p className="studio-alert studio-alert--error" role="alert">{state.error}</p>}
      <button className="studio-button studio-button--primary" disabled={pending}>{pending ? "Creating your account…" : "Create account"}</button>
    </form>
  );
}

export function ResetForm({ token, email }: { token: string; email: string }) {
  const [state, action, pending] = useActionState<LinkFormState, FormData>(acceptResetAction.bind(null, token), {});
  return (
    <form action={action} className="studio-card" style={{ padding: 0, border: 0 }}>
      <input type="email" value={email} autoComplete="username" readOnly hidden />
      <PasswordFields />
      {state.error && <p className="studio-alert studio-alert--error" role="alert">{state.error}</p>}
      <button className="studio-button studio-button--primary" disabled={pending}>{pending ? "Saving…" : "Set new password"}</button>
    </form>
  );
}
