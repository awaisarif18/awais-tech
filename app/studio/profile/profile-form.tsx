"use client";

import { useRouter } from "next/navigation";
import { useActionState, useRef, useState } from "react";
import { authClient } from "../../lib/studio/auth-client";
import { uploadImage } from "../media/media-client";
import { saveProfileAction, type ProfileState } from "./actions";

type Profile = {
  displayName: string;
  jobTitle: string;
  bio: string;
  avatar: { id: string; url: string } | null;
  links: { website?: string; linkedin?: string; x?: string; github?: string };
};

export function ProfileForm({ profile, library }: { profile: Profile; library: { id: string; url: string }[] }) {
  const [state, action, pending] = useActionState<ProfileState, FormData>(saveProfileAction, {});
  const [avatar, setAvatar] = useState(profile.avatar);
  const [bio, setBio] = useState(profile.bio);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const fileInput = useRef<HTMLInputElement>(null);

  return (
    <form action={action} className="studio-card">
      <h2>Author profile</h2>
      <p className="studio-hint">Shown in the author box under posts that carry your name, and on your author page.</p>
      <div className="profile-avatar">
        {avatar ? (
          // eslint-disable-next-line @next/next/no-img-element -- studio preview
          <img src={avatar.url} alt="" />
        ) : <span aria-hidden="true">{profile.displayName.slice(0, 1).toUpperCase()}</span>}
        <div className="studio-toolbar-row">
          <input type="hidden" name="avatarMediaId" value={avatar?.id ?? ""} />
          <input
            ref={fileInput}
            type="file"
            accept="image/*"
            hidden
            onChange={async (event) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              if (!file) return;
              setUploading(true);
              setUploadError("");
              try {
                const item = await uploadImage(file, `Photo of ${profile.displayName}`);
                setAvatar({ id: item.id, url: item.url });
              } catch (error) {
                setUploadError(error instanceof Error ? error.message : "Upload failed.");
              }
              setUploading(false);
            }}
          />
          <button type="button" className="studio-button" disabled={uploading} onClick={() => fileInput.current?.click()}>{uploading ? "Uploading…" : "Upload photo"}</button>
          {library.length > 0 && (
            <details className="ed-picker">
              <summary className="studio-button">Choose from media</summary>
              <div className="ed-picker-grid">
                {library.map((item) => (
                  <button type="button" key={item.id} onClick={() => setAvatar(item)} aria-pressed={item.id === avatar?.id} aria-label="Use this image">
                    {/* eslint-disable-next-line @next/next/no-img-element -- studio thumbnails */}
                    <img src={item.url} alt="" loading="lazy" />
                  </button>
                ))}
              </div>
            </details>
          )}
          {avatar && <button type="button" className="studio-button studio-button--ghost" onClick={() => setAvatar(null)}>Remove</button>}
        </div>
      </div>
      {uploadError && <p className="studio-alert studio-alert--error" role="alert">{uploadError}</p>}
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
      {state.ok && <p className="studio-alert studio-alert--ok" role="status">Profile saved.</p>}
      <div><button className="studio-button studio-button--primary" disabled={pending}>{pending ? "Saving…" : "Save profile"}</button></div>
    </form>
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
