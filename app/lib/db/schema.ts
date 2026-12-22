import { sql } from "drizzle-orm";
import { index, integer, primaryKey, sqliteTable, text } from "drizzle-orm/sqlite-core";
import { user } from "./auth-schema";

export * from "./auth-schema";

const now = sql`(unixepoch() * 1000)`;
const createdAt = () => integer("created_at", { mode: "timestamp_ms" }).notNull().default(now);

export const postStatuses = ["draft", "review", "published", "archived"] as const;
export type PostStatus = (typeof postStatuses)[number];

/** One level of folders for the media library. Deleting a folder moves its images to "Unsorted". */
export const mediaFolders = sqliteTable("media_folders", {
  id: text("id").primaryKey(),
  name: text("name").notNull().unique(),
  position: integer("position").notNull().default(0),
  createdBy: text("created_by").references(() => user.id, { onDelete: "set null" }),
  createdAt: createdAt(),
});

export const media = sqliteTable("media", {
  id: text("id").primaryKey(),
  fileName: text("file_name").notNull().unique(),
  /** The name shown in the library. Renaming never changes the file's address. */
  name: text("name").notNull().default(""),
  originalName: text("original_name").notNull().default(""),
  folderId: text("folder_id").references(() => mediaFolders.id, { onDelete: "set null" }),
  /** Custom order inside a folder. */
  position: integer("position").notNull().default(0),
  /** Fingerprint of the uploaded file, to spot the same photo uploaded twice. */
  sha256: text("sha256"),
  width: integer("width").notNull(),
  height: integer("height").notNull(),
  bytes: integer("bytes").notNull(),
  alt: text("alt").notNull().default(""),
  uploadedBy: text("uploaded_by").references(() => user.id, { onDelete: "set null" }),
  createdAt: createdAt(),
}, (table) => [index("media_folder_idx").on(table.folderId, table.position), index("media_sha256_idx").on(table.sha256)]);

export const posts = sqliteTable("posts", {
  id: text("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  status: text("status", { enum: postStatuses }).notNull().default("draft"),
  title: text("title").notNull().default(""),
  excerpt: text("excerpt").notNull().default(""),
  contentJson: text("content_json", { mode: "json" }).notNull(),
  contentText: text("content_text").notNull().default(""),
  seoTitle: text("seo_title").notNull().default(""),
  seoDescription: text("seo_description").notNull().default(""),
  focusKeyword: text("focus_keyword").notNull().default(""),
  canonicalUrl: text("canonical_url").notNull().default(""),
  noindex: integer("noindex", { mode: "boolean" }).notNull().default(false),
  coverMediaId: text("cover_media_id").references(() => media.id, { onDelete: "set null" }),
  /** The part of the cover that stays visible when it's cropped: "across down", in percent. */
  coverFocus: text("cover_focus").notNull().default("50 50"),
  authorId: text("author_id").references(() => user.id, { onDelete: "set null" }),
  /** Shown at the top of the blog. At most one post has this; without one, the newest post is shown. */
  featured: integer("featured", { mode: "boolean" }).notNull().default(false),
  /** The post suggested under "Continue reading". Null picks one automatically. */
  nextPostId: text("next_post_id"),
  /** Posts with the same name here form a series, in order of `seriesPart`. Empty means none. */
  seriesName: text("series_name").notNull().default(""),
  seriesPart: integer("series_part"),
  /** Where visitors of an archived post are sent, if anywhere. Cleared when the post is restored. */
  archivedToId: text("archived_to_id"),
  /** Service pages and case studies that list this post, as site paths (see content/post-pages.ts). */
  showOn: text("show_on", { mode: "json" }).$type<string[]>().notNull().default([]),
  /** Whose name the public sees. Null means the site owner. */
  bylineId: text("byline_id").references(() => user.id, { onDelete: "set null" }),
  publishedAt: integer("published_at", { mode: "timestamp_ms" }),
  /** When search engines were last told about this post through IndexNow. */
  indexnowPingedAt: integer("indexnow_pinged_at", { mode: "timestamp_ms" }),
  createdAt: createdAt(),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull().default(now),
  version: integer("version").notNull().default(1),
  /** Edits to a published post wait here until someone clicks "Update live post". */
  pendingJson: text("pending_json", { mode: "json" }),
  source: text("source", { enum: ["manual", "api", "youtube", "import"] }).notNull().default("manual"),
  sourceRef: text("source_ref"),
}, (table) => [
  index("posts_status_published_idx").on(table.status, table.publishedAt),
]);

export const postRevisions = sqliteTable("post_revisions", {
  id: text("id").primaryKey(),
  postId: text("post_id").notNull().references(() => posts.id, { onDelete: "cascade" }),
  version: integer("version").notNull(),
  title: text("title").notNull(),
  contentJson: text("content_json", { mode: "json" }).notNull(),
  editorId: text("editor_id").references(() => user.id, { onDelete: "set null" }),
  note: text("note").notNull().default(""),
  /** The whole post at this point (fields, tags, body). Older rows only have title and body. */
  data: text("data", { mode: "json" }),
  /** Milestones are kept forever. Checkpoints from autosave are pruned after 30 days. */
  kind: text("kind", { enum: ["milestone", "checkpoint"] }).notNull().default("milestone"),
  createdAt: createdAt(),
}, (table) => [index("post_revisions_post_idx").on(table.postId, table.version)]);

export const reviewActions = ["submitted", "withdrawn", "changes_requested", "published"] as const;

export const postReviews = sqliteTable("post_reviews", {
  id: text("id").primaryKey(),
  postId: text("post_id").notNull().references(() => posts.id, { onDelete: "cascade" }),
  userId: text("user_id").references(() => user.id, { onDelete: "set null" }),
  action: text("action", { enum: reviewActions }).notNull(),
  note: text("note").notNull().default(""),
  createdAt: createdAt(),
}, (table) => [index("post_reviews_post_idx").on(table.postId, table.createdAt)]);

/** One-time links: invites create an account, resets set a new password. Only a hash of the token is stored. */
export const invites = sqliteTable("invites", {
  id: text("id").primaryKey(),
  tokenHash: text("token_hash").notNull().unique(),
  kind: text("kind", { enum: ["invite", "reset"] }).notNull(),
  email: text("email").notNull(),
  name: text("name").notNull().default(""),
  role: text("role").notNull().default("writer"),
  userId: text("user_id").references(() => user.id, { onDelete: "cascade" }),
  createdBy: text("created_by").references(() => user.id, { onDelete: "set null" }),
  expiresAt: integer("expires_at", { mode: "timestamp_ms" }).notNull(),
  usedAt: integer("used_at", { mode: "timestamp_ms" }),
  revokedAt: integer("revoked_at", { mode: "timestamp_ms" }),
  createdAt: createdAt(),
});

export type AuthorLinks = { website?: string; linkedin?: string; x?: string; github?: string };

/** Before 0005. Kept only so the migration history stays consistent; use `authors`. */
export const authorProfiles = sqliteTable("author_profiles", {
  userId: text("user_id").primaryKey().references(() => user.id, { onDelete: "cascade" }),
  slug: text("slug").notNull().unique(),
  displayName: text("display_name").notNull(),
  jobTitle: text("job_title").notNull().default(""),
  bio: text("bio").notNull().default(""),
  avatarMediaId: text("avatar_media_id").references(() => media.id, { onDelete: "set null" }),
  links: text("links", { mode: "json" }).$type<AuthorLinks>().notNull().default({}),
  isOwner: integer("is_owner", { mode: "boolean" }).notNull().default(false),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull().default(now),
});

export const tags = sqliteTable("tags", {
  id: text("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
});

export const postTags = sqliteTable("post_tags", {
  postId: text("post_id").notNull().references(() => posts.id, { onDelete: "cascade" }),
  tagId: text("tag_id").notNull().references(() => tags.id, { onDelete: "cascade" }),
}, (table) => [primaryKey({ columns: [table.postId, table.tagId] })]);

/** Old slugs keep working after a post is renamed. */
export const redirects = sqliteTable("redirects", {
  fromSlug: text("from_slug").primaryKey(),
  postId: text("post_id").notNull().references(() => posts.id, { onDelete: "cascade" }),
  createdAt: createdAt(),
});

export const auditLog = sqliteTable("audit_log", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  at: createdAt(),
  userId: text("user_id").references(() => user.id, { onDelete: "set null" }),
  action: text("action").notNull(),
  target: text("target").notNull().default(""),
  detail: text("detail").notNull().default(""),
});

/**
 * Everyone who can be credited on a post. Team members share their account id;
 * guest authors have no login (user_id is empty).
 */
export const authors = sqliteTable("authors", {
  id: text("id").primaryKey(),
  userId: text("user_id").unique().references(() => user.id, { onDelete: "set null" }),
  slug: text("slug").notNull().unique(),
  displayName: text("display_name").notNull(),
  jobTitle: text("job_title").notNull().default(""),
  bio: text("bio").notNull().default(""),
  avatarMediaId: text("avatar_media_id").references(() => media.id, { onDelete: "set null" }),
  links: text("links", { mode: "json" }).$type<AuthorLinks>().notNull().default({}),
  isOwner: integer("is_owner", { mode: "boolean" }).notNull().default(false),
  createdBy: text("created_by").references(() => user.id, { onDelete: "set null" }),
  createdAt: createdAt(),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull().default(now),
});

/** Who is credited on a post, in order. The first is the lead author ("By A, with B"). */
export const postAuthors = sqliteTable("post_authors", {
  postId: text("post_id").notNull().references(() => posts.id, { onDelete: "cascade" }),
  authorId: text("author_id").notNull().references(() => authors.id, { onDelete: "cascade" }),
  position: integer("position").notNull().default(0),
}, (table) => [primaryKey({ columns: [table.postId, table.authorId] }), index("post_authors_author_idx").on(table.authorId)]);

export const subscriberStatuses = ["pending", "active", "unsubscribed"] as const;

/** Why someone is off the list: our link, the link in a Resend newsletter, a dead address, or a spam complaint. */
export const unsubscribeReasons = ["", "link", "resend", "bounced", "complained"] as const;

/** Newsletter subscribers: double opt-in, nothing stored beyond the email and its status. */
export const newsletterSubscribers = sqliteTable("newsletter_subscribers", {
  id: text("id").primaryKey(),
  email: text("email").notNull().unique(),
  status: text("status", { enum: subscriberStatuses }).notNull().default("pending"),
  confirmTokenHash: text("confirm_token_hash"),
  confirmSentAt: integer("confirm_sent_at", { mode: "timestamp_ms" }),
  unsubscribeToken: text("unsubscribe_token").notNull().unique(),
  source: text("source").notNull().default(""),
  createdAt: createdAt(),
  confirmedAt: integer("confirmed_at", { mode: "timestamp_ms" }),
  unsubscribedAt: integer("unsubscribed_at", { mode: "timestamp_ms" }),
  unsubscribeReason: text("unsubscribe_reason", { enum: unsubscribeReasons }).notNull().default(""),
  resendContactId: text("resend_contact_id"),
  /** This person's latest status hasn't reached Resend yet. */
  needsSync: integer("needs_sync", { mode: "boolean" }).notNull().default(true),
}, (table) => [index("newsletter_status_idx").on(table.status)]);

/** "sending" also covers sends whose outcome is unknown, until someone checks them with Resend. */
export const sendStatuses = ["sending", "sent", "failed"] as const;

export type SendStats = { delivered: number; opened: number; clicked: number; bounced: number; complained: number; unsubscribed: number; checkedAt: string };

/** Every newsletter sent about a post. Kept when the post is deleted. */
export const newsletterSends = sqliteTable("newsletter_sends", {
  id: text("id").primaryKey(),
  postId: text("post_id").references(() => posts.id, { onDelete: "set null" }),
  subject: text("subject").notNull(),
  note: text("note").notNull().default(""),
  status: text("status", { enum: sendStatuses }).notNull().default("sending"),
  broadcastId: text("broadcast_id"),
  recipients: integer("recipients").notNull().default(0),
  error: text("error").notNull().default(""),
  stats: text("stats", { mode: "json" }).$type<SendStats>(),
  sentBy: text("sent_by").references(() => user.id, { onDelete: "set null" }),
  createdAt: createdAt(),
  sentAt: integer("sent_at", { mode: "timestamp_ms" }),
}, (table) => [index("newsletter_sends_post_idx").on(table.postId, table.createdAt)]);

/** Views of a post per UTC day. Only a count: nothing about who read it. */
export const postViews = sqliteTable("post_views", {
  postId: text("post_id").notNull().references(() => posts.id, { onDelete: "cascade" }),
  day: text("day").notNull(),
  views: integer("views").notNull().default(0),
}, (table) => [primaryKey({ columns: [table.postId, table.day] })]);

/**
 * Comments the team leaves on a post while editing. Readers never see them.
 * They live outside the post: `quote` is the text a comment is about, and `before` and `after`
 * are the words around it, which is how the editor finds the place again.
 */
export const postComments = sqliteTable("post_comments", {
  id: text("id").primaryKey(),
  postId: text("post_id").notNull().references(() => posts.id, { onDelete: "cascade" }),
  userId: text("user_id").references(() => user.id, { onDelete: "set null" }),
  /** Set on replies. Only the first comment has a quote and can be resolved. */
  parentId: text("parent_id"),
  body: text("body").notNull(),
  quote: text("quote").notNull().default(""),
  before: text("before").notNull().default(""),
  after: text("after").notNull().default(""),
  createdAt: createdAt(),
  resolvedAt: integer("resolved_at", { mode: "timestamp_ms" }),
  resolvedBy: text("resolved_by").references(() => user.id, { onDelete: "set null" }),
}, (table) => [index("post_comments_post_idx").on(table.postId, table.createdAt)]);
