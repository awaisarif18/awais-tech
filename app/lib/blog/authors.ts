import "server-only";
import { randomUUID } from "node:crypto";
import { and, asc, eq, inArray, isNull, ne, or } from "drizzle-orm";
import { role as ownerRole, siteName, siteUrl, personId } from "../../content/seo";
import { getDb } from "../db";
import { authors, media, postAuthors, user, type AuthorLinks } from "../db/schema";
import { mediaUrl } from "../studio/media";
import { slugify } from "./content";

export type Author = {
  id: string;
  userId: string | null;
  slug: string;
  name: string;
  jobTitle: string;
  bio: string;
  links: AuthorLinks;
  isOwner: boolean;
  isGuest: boolean;
  avatar: { url: string; width: number; height: number } | null;
};

/** Used when the owner has no author row yet (a fresh database before setup). */
const fallbackOwner: Author = {
  id: "owner", userId: null, slug: "awais-arif", name: siteName, jobTitle: ownerRole, bio: "", links: {}, isOwner: true, isGuest: false, avatar: null,
};

type Row = { author: typeof authors.$inferSelect; avatar: typeof media.$inferSelect | null };

function toAuthor({ author, avatar }: Row): Author {
  return {
    id: author.id,
    userId: author.userId,
    slug: author.slug,
    name: author.displayName,
    jobTitle: author.jobTitle || (author.isOwner ? ownerRole : ""),
    bio: author.bio,
    links: author.links ?? {},
    isOwner: author.isOwner,
    isGuest: !author.userId,
    avatar: avatar ? { url: mediaUrl(avatar), width: avatar.width, height: avatar.height } : null,
  };
}

function selectAuthors() {
  return getDb().select({ author: authors, avatar: media }).from(authors).leftJoin(media, eq(authors.avatarMediaId, media.id));
}

/** Every author plus the owner. Small enough to load whole. */
export function loadAuthors() {
  const all = selectAuthors().all().map(toAuthor);
  const owner = all.find((author) => author.isOwner) ?? fallbackOwner;
  const byId = new Map(all.map((author) => [author.id, author]));
  /** The authors credited on a post, in order. A post with none is credited to the owner. */
  const credited = (ids: string[]) => {
    const found = ids.map((id) => byId.get(id)).filter((author): author is Author => Boolean(author));
    return found.length ? found : [owner];
  };
  return { owner, all, byId, credited };
}

/** Author ids per post, in order, for many posts at once. */
export function authorIdsFor(postIds: string[]) {
  const map = new Map<string, string[]>();
  if (!postIds.length) return map;
  const rows = getDb().select().from(postAuthors).where(inArray(postAuthors.postId, postIds)).orderBy(asc(postAuthors.position)).all();
  for (const row of rows) map.set(row.postId, [...(map.get(row.postId) ?? []), row.authorId]);
  return map;
}

/** "Awais Arif", "Awais Arif, with Wendy Writer", "Awais Arif, with Wendy Writer and Sam Guest". */
export function bylineText(list: Pick<Author, "name">[]) {
  const [lead, ...rest] = list.map((author) => author.name);
  if (!rest.length) return lead ?? siteName;
  const others = rest.length === 1 ? rest[0] : `${rest.slice(0, -1).join(", ")} and ${rest.at(-1)}`;
  return `${lead}, with ${others}`;
}

export function getAuthorBySlug(slug: string) {
  const row = selectAuthors().where(eq(authors.slug, slug)).get();
  if (row) return toAuthor(row);
  return slug === fallbackOwner.slug && !selectAuthors().where(eq(authors.isOwner, true)).get() ? fallbackOwner : null;
}

export function getAuthor(id: string) {
  const row = selectAuthors().where(eq(authors.id, id)).get();
  return row ? { ...row.author, avatar: row.avatar ? { id: row.avatar.id, url: mediaUrl(row.avatar) } : null } : null;
}

/** A team member's own author record (their author id is their account id). */
export const getProfile = (userId: string) => getAuthor(userId);

function uniqueAuthorSlug(name: string, exceptId?: string) {
  const db = getDb();
  const base = slugify(name, 60) || "author";
  const taken = (slug: string) => Boolean(db.select({ id: authors.id }).from(authors)
    .where(exceptId ? and(eq(authors.slug, slug), ne(authors.id, exceptId)) : eq(authors.slug, slug)).get());
  if (!taken(base)) return base;
  for (let n = 2; ; n += 1) if (!taken(`${base}-${n}`)) return `${base}-${n}`;
}

/** Creates the author record for a new account. The first admin becomes the site owner. */
export function createProfile(userId: string, name: string, isOwner = false) {
  getDb().insert(authors).values({
    id: userId,
    userId,
    slug: isOwner ? fallbackOwner.slug : uniqueAuthorSlug(name),
    displayName: name,
    isOwner,
  }).onConflictDoNothing().run();
}

export type ProfilePatch = { displayName: string; jobTitle: string; bio: string; avatarMediaId: string | null; links: AuthorLinks };

export function updateProfile(userId: string, patch: ProfilePatch) {
  const db = getDb();
  if (!db.select({ id: authors.id }).from(authors).where(eq(authors.id, userId)).get()) createProfile(userId, patch.displayName);
  db.update(authors).set({ ...patch, updatedAt: new Date() }).where(eq(authors.id, userId)).run();
}

/* Guest authors: credited on posts, no login. Managed by editors and admins. */

export function saveGuestAuthor(id: string | null, patch: ProfilePatch, createdBy: string) {
  const db = getDb();
  if (id) {
    const existing = db.select().from(authors).where(eq(authors.id, id)).get();
    if (!existing || existing.userId) throw new Error("Only guest authors can be edited here.");
    db.update(authors).set({ ...patch, updatedAt: new Date() }).where(eq(authors.id, id)).run();
    return id;
  }
  const newId = randomUUID();
  db.insert(authors).values({ id: newId, slug: uniqueAuthorSlug(patch.displayName), ...patch, createdBy }).run();
  return newId;
}

export function creditCount(authorId: string) {
  return getDb().select({ postId: postAuthors.postId }).from(postAuthors).where(eq(postAuthors.authorId, authorId)).all().length;
}

export function deleteGuestAuthor(id: string) {
  const db = getDb();
  const existing = db.select().from(authors).where(eq(authors.id, id)).get();
  if (!existing || existing.userId) throw new Error("Only guest authors can be deleted.");
  if (creditCount(id)) throw new Error("This author is credited on posts. Remove them from those posts first.");
  db.delete(authors).where(eq(authors.id, id)).run();
}

/** Everyone who can be credited: guests and team members who aren't suspended. */
export function listAuthorOptions() {
  return getDb()
    .select({ id: authors.id, name: authors.displayName, isOwner: authors.isOwner, userId: authors.userId })
    .from(authors)
    .leftJoin(user, eq(authors.userId, user.id))
    .where(or(isNull(authors.userId), isNull(user.banned), eq(user.banned, false)))
    .orderBy(asc(authors.displayName))
    .all()
    .map(({ userId, ...option }) => ({ ...option, isGuest: !userId }));
}

/** Matches names or slugs from imported Markdown to authors. */
export function findAuthorsByName(names: string[]) {
  const all = loadAuthors().all;
  const found: Author[] = [];
  const unknown: string[] = [];
  for (const name of names) {
    const key = name.trim().toLowerCase();
    const match = all.find((author) => author.name.toLowerCase() === key || author.slug === slugify(key, 60));
    if (match && !found.includes(match)) found.push(match);
    else if (!match) unknown.push(name);
  }
  return { found, unknown };
}

export const authorPath = (author: Pick<Author, "slug">) => `/blog/authors/${author.slug}`;

/** The plain data the article and author box render. */
export function articleAuthor(author: Author) {
  return { name: author.name, href: authorPath(author), jobTitle: author.jobTitle, bio: author.bio, avatar: author.avatar };
}

/** schema.org Person for a credited author. The owner is the same Person as the homepage. */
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
