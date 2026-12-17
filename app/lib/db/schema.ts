import { sql } from "drizzle-orm";
import { index, integer, primaryKey, sqliteTable, text } from "drizzle-orm/sqlite-core";
import { user } from "./auth-schema";

export * from "./auth-schema";

const now = sql`(unixepoch() * 1000)`;
const createdAt = () => integer("created_at", { mode: "timestamp_ms" }).notNull().default(now);

export const postStatuses = ["draft", "review", "published", "archived"] as const;
export type PostStatus = (typeof postStatuses)[number];

export const media = sqliteTable("media", {
  id: text("id").primaryKey(),
  fileName: text("file_name").notNull().unique(),
  width: integer("width").notNull(),
  height: integer("height").notNull(),
  bytes: integer("bytes").notNull(),
  alt: text("alt").notNull().default(""),
  uploadedBy: text("uploaded_by").references(() => user.id, { onDelete: "set null" }),
  createdAt: createdAt(),
});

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
  authorId: text("author_id").references(() => user.id, { onDelete: "set null" }),
  publishedAt: integer("published_at", { mode: "timestamp_ms" }),
  createdAt: createdAt(),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull().default(now),
  version: integer("version").notNull().default(1),
  /** Edits to a published post wait here until someone clicks "Update live post". */
  pendingJson: text("pending_json", { mode: "json" }),
  source: text("source", { enum: ["manual", "api", "youtube"] }).notNull().default("manual"),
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
  createdAt: createdAt(),
}, (table) => [index("post_revisions_post_idx").on(table.postId, table.version)]);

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
