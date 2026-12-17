import "server-only";
import type { AuthorLinks } from "../db/schema";
import { getMedia } from "../studio/media";
import type { ProfilePatch } from "./authors";

export class AuthorFormError extends Error {}

const linkFields = ["website", "linkedin", "x", "github"] as const;

function cleanUrl(value: FormDataEntryValue | null) {
  const text = String(value ?? "").trim();
  if (!text) return undefined;
  try {
    const url = new URL(text);
    if (url.protocol !== "https:" && url.protocol !== "http:") throw new Error();
    return url.toString().slice(0, 300);
  } catch {
    throw new AuthorFormError(`“${text.slice(0, 60)}” isn’t a full web address. Start it with https://`);
  }
}

/** Reads and checks the author fields shared by Profile and guest authors. */
export function readAuthorForm(form: FormData): ProfilePatch {
  const displayName = String(form.get("displayName") ?? "").trim().slice(0, 80);
  if (!displayName) throw new AuthorFormError("Enter the name readers should see.");
  const avatarMediaId = String(form.get("avatarMediaId") ?? "") || null;
  if (avatarMediaId && !getMedia(avatarMediaId)) throw new AuthorFormError("That photo no longer exists. Pick another.");
  const links: AuthorLinks = {};
  for (const field of linkFields) {
    const url = cleanUrl(form.get(field));
    if (url) links[field] = url;
  }
  return {
    displayName,
    jobTitle: String(form.get("jobTitle") ?? "").trim().slice(0, 80),
    bio: String(form.get("bio") ?? "").trim().slice(0, 300),
    avatarMediaId,
    links,
  };
}
