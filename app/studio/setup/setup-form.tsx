"use client";

import { useActionState } from "react";
import { createFirstAdmin, type SetupState } from "./actions";

export function SetupForm() {
  const [state, action, pending] = useActionState<SetupState, FormData>(createFirstAdmin, {});
  return (
    <form action={action} className="studio-card" style={{ padding: 0, border: 0 }}>
      <label className="studio-field">
        <span>Setup token</span>
        <input type="password" name="token" autoComplete="off" required />
        <small>From the server’s secrets file.</small>
      </label>
      <label className="studio-field">
        <span>Your name</span>
        <input type="text" name="name" autoComplete="name" required />
      </label>
      <label className="studio-field">
        <span>Email</span>
        <input type="email" name="email" autoComplete="username" required />
      </label>
      <label className="studio-field">
        <span>Password</span>
        <input type="password" name="password" autoComplete="new-password" minLength={12} required />
        <small>At least 12 characters.</small>
      </label>
      {state.error && <p className="studio-alert studio-alert--error" role="alert">{state.error}</p>}
      <button className="studio-button studio-button--primary" disabled={pending}>Create admin</button>
    </form>
  );
}
