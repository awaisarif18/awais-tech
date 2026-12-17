"use client";

import { useRouter } from "next/navigation";
import { useActionState, useState } from "react";
import { authClient } from "../../lib/studio/auth-client";
import { MediaPicker } from "../media/media-library";
import { saveProfileAction, type ProfileState } from "./actions";

type Profile = {
  displayName: string;
  jobTitle: string;
  bio: string;
  avatar: { id: string; url: string } | null;
  links: { website?: string; linkedin?: string; x?: string; github?: string };
};

/** Used for your own profile and, with another action, for guest authors. */
export function ProfileForm({ profile, saveAction = saveProfileAction, heading = "Author profile", intro, submitLabel = "Save profile", onSaved }: {
  profile: Profile;
  saveAction?: (state: ProfileState, form: FormData) => Promise<ProfileState>;
  heading?: string;
  intro?: string;
  submitLabel?: string;
  onSaved?: () => void;
}) {
  const [state, action, pending] = useActionState<ProfileState, FormData>(async (previous, form) => {
    const result = await saveAction(previous, form);
    if (result.ok) onSaved?.();
    return result;
  }, {});
  const [avatar, setAvatar] = useState(profile.avatar);
  const [bio, setBio] = useState(profile.bio);
  const [picking, setPicking] = useState(false);

  return (
    <>
    <form action={action} className="studio-card">
      <h2>{heading}</h2>
      <p className="studio-hint">{intro ?? "Shown in the author box under posts that carry your name, and on your author page."}</p>
      <div className="profile-avatar">
        {avatar ? (
          // eslint-disable-next-line @next/next/no-img-element -- studio preview
          <img src={avatar.url} alt="" />
        ) : <span aria-hidden="true">{profile.displayName.slice(0, 1).toUpperCase()}</span>}
        <div className="studio-toolbar-row">
          <input type="hidden" name="avatarMediaId" value={avatar?.id ?? ""} />
          <button type="button" className="studio-button" onClick={() => setPicking(true)}>{avatar ? "Change photo" : "Choose photo"}</button>
          {avatar && <button type="button" className="studio-button studio-button--ghost" onClick={() => setAvatar(null)}>Remove</button>}
        </div>
      </div>
      <label className="studio-field"><span>Name readers see</span><input type="text" name="displayName" defaultValue={profile.displayName} maxLength={80} required /></label>
      <label className="studio-field"><span>Job title</span><input type="text" name="jobTitle" defaultValue={profile.jobTitle} maxLength={80} placeholder="Technical writer" /></label>
      <label className="studio-field">
        <span>Short bio <span className="ed-counter">{bio.length}/300</span></span>
        <textarea name="bio" rows={3} maxLength={300} value={bio} onChange={(event) => setBio(event.target.value)} placeholder="One or two sentences about what you write about." />
      </label>
      <fieldset className="profile-links">
        <legend>Links</legend>
        <label className="studio-field"><span>Website</span><input type="url" name="website" defaultValue={profile.links.website} placeholder="https://" /></label>
        <label className="studio-field"><span>LinkedIn</span><input type="url" name="linkedin" defaultValue={profile.links.linkedin} placeholder="https://www.linkedin.com/in/…" /></label>
        <label className="studio-field"><span>X</span><input type="url" name="x" defaultValue={profile.links.x} placeholder="https://x.com/…" /></label>
        <label className="studio-field"><span>GitHub</span><input type="url" name="github" defaultValue={profile.links.github} placeholder="https://github.com/…" /></label>
      </fieldset>
      {state.error && <p className="studio-alert studio-alert--error" role="alert">{state.error}</p>}
      {state.ok && <p className="studio-alert studio-alert--ok" role="status">Saved.</p>}
      <div><button className="studio-button studio-button--primary" disabled={pending}>{pending ? "Saving…" : submitLabel}</button></div>
    </form>
      <MediaPicker
        open={picking}
        title="Choose your profile photo"
        multiple={false}
        onClose={() => setPicking(false)}
        onPick={(items) => { if (items[0]) setAvatar({ id: items[0].id, url: items[0].url }); }}
      />
    </>
  );
}

export function SignOutOthers({ count }: { count: number }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  if (count === 0) return null;
  return (
    <button
      type="button"
      className="studio-button"
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        await authClient.revokeOtherSessions();
        setBusy(false);
        router.refresh();
      }}
    >
      Sign out {count} other {count === 1 ? "device" : "devices"}
    </button>
  );
}
