import "server-only";
import { and, eq, isNull, ne, or } from "drizzle-orm";
import { role as ownerRole, siteName, siteUrl, personId } from "../../content/seo";
import { getDb } from "../db";
import { authorProfiles, media, user, type AuthorLinks } from "../db/schema";
import { mediaUrl } from "../studio/media";
import { slugify } from "./content";

export type Author = {
  userId: string | null;
  slug: string;
  name: string;
  jobTitle: string;
  bio: string;
  links: AuthorLinks;
  isOwner: boolean;
  avatar: { url: string; width: number; height: number } | null;
};

/** Used when the owner has no profile row yet (a fresh database before setup). */
const fallbackOwner: Author = { userId: null, slug: "awais-arif", name: siteName, jobTitle: ownerRole, bio: "", links: {}, isOwner: true, avatar: null };

function toAuthor(row: { profile: typeof authorProfiles.$inferSelect; avatar: typeof media.$inferSelect | null }): Author {
  const { profile, avatar } = row;
  return {
    userId: profile.userId,
    slug: profile.slug,
    name: profile.displayName,
    jobTitle: profile.jobTitle || (profile.isOwner ? ownerRole : ""),
    bio: profile.bio,
    links: profile.links ?? {},
    isOwner: profile.isOwner,
    avatar: avatar ? { url: mediaUrl(avatar), width: avatar.width, height: avatar.height } : null,
  };
}

function selectProfiles() {
  return getDb().select({ profile: authorProfiles, avatar: media }).from(authorProfiles).leftJoin(media, eq(authorProfiles.avatarMediaId, media.id));
}

/** Every profile, keyed by user id, plus the owner. Small enough to load whole. */
export function loadAuthors() {
  const all = selectProfiles().all().map(toAuthor);
  const owner = all.find((author) => author.isOwner) ?? fallbackOwner;
  const byId = new Map(all.map((author) => [author.userId!, author]));
  return { owner, resolve: (bylineId: string | null) => (bylineId && byId.get(bylineId)) || owner, all };
}

export function getAuthorBySlug(slug: string) {
  const row = selectProfiles().where(eq(authorProfiles.slug, slug)).get();
  if (row) return toAuthor(row);
  return slug === fallbackOwner.slug && !selectProfiles().where(eq(authorProfiles.isOwner, true)).get() ? fallbackOwner : null;
}

export function getProfile(userId: string) {
  const row = selectProfiles().where(eq(authorProfiles.userId, userId)).get();
  return row ? { ...row.profile, avatar: row.avatar ? { id: row.avatar.id, url: mediaUrl(row.avatar) } : null } : null;
}

function uniqueAuthorSlug(name: string, exceptUserId?: string) {
  const db = getDb();
  const base = slugify(name, 60) || "author";
  const taken = (slug: string) => Boolean(db.select({ id: authorProfiles.userId }).from(authorProfiles)
    .where(exceptUserId ? and(eq(authorProfiles.slug, slug), ne(authorProfiles.userId, exceptUserId)) : eq(authorProfiles.slug, slug)).get());
  if (!taken(base)) return base;
  for (let n = 2; ; n += 1) if (!taken(`${base}-${n}`)) return `${base}-${n}`;
}

/** Creates a profile for a new account. The first admin becomes the site owner. */
export function createProfile(userId: string, name: string, isOwner = false) {
  getDb().insert(authorProfiles).values({
    userId,
    slug: isOwner ? fallbackOwner.slug : uniqueAuthorSlug(name),
    displayName: name,
    isOwner,
  }).onConflictDoNothing().run();
}

export type ProfilePatch = { displayName: string; jobTitle: string; bio: string; avatarMediaId: string | null; links: AuthorLinks };

export function updateProfile(userId: string, patch: ProfilePatch) {
  const db = getDb();
  const existing = db.select().from(authorProfiles).where(eq(authorProfiles.userId, userId)).get();
  if (!existing) createProfile(userId, patch.displayName);
  db.update(authorProfiles).set({ ...patch, updatedAt: new Date() }).where(eq(authorProfiles.userId, userId)).run();
}

/** People who can be credited on a post: everyone with a profile who isn't suspended. */
export function listBylineOptions() {
  return getDb()
    .select({ id: authorProfiles.userId, name: authorProfiles.displayName, isOwner: authorProfiles.isOwner })
    .from(authorProfiles)
    .innerJoin(user, eq(authorProfiles.userId, user.id))
    .where(or(isNull(user.banned), eq(user.banned, false)))
    .all();
}

export const authorPath = (author: Pick<Author, "slug">) => `/blog/authors/${author.slug}`;

/** The plain data the article and author box render. */
export function articleAuthor(author: Author) {
  return { name: author.name, href: authorPath(author), jobTitle: author.jobTitle, bio: author.bio, avatar: author.avatar };
}

/** schema.org Person for a byline. The owner is the same Person as the homepage. */
export function authorSchema(author: Author) {
  const url = `${siteUrl}${authorPath(author)}`;
  const sameAs = Object.values(author.links).filter(Boolean);
  if (author.isOwner) return { "@type": "Person", "@id": personId, name: author.name, jobTitle: author.jobTitle || ownerRole, url: `${siteUrl}/` };
  return {
    "@type": "Person",
    name: author.name,
    url,
    ...(author.jobTitle ? { jobTitle: author.jobTitle } : {}),
    ...(author.avatar ? { image: `${siteUrl}${author.avatar.url}` } : {}),
    ...(sameAs.length ? { sameAs } : {}),
  };
}
