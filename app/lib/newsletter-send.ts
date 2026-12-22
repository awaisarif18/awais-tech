import "server-only";
import { randomUUID } from "node:crypto";
import { and, desc, eq, inArray, lte } from "drizzle-orm";
import { siteUrl } from "../content/seo";
import { bylineText, loadAuthors } from "./blog/authors";
import { getPublishedPost } from "./blog/posts";
import { getDb } from "./db";
import { newsletterSends, posts, user, type SendStats } from "./db/schema";
import { sendEmail } from "./email";
import { NewsletterError } from "./newsletter";
import { newsletterEmail, safeText, unsubscribePlaceholder, type NewsletterPost } from "./newsletter-email";
import { broadcastsEnabled, syncWithResend } from "./newsletter-sync";
import { resend, ResendError, resendList } from "./resend";
import { mediaUrl } from "./studio/media";

const baseUrl = () => (process.env.BETTER_AUTH_URL ?? siteUrl).replace(/\/$/, "");
const reasonOf = (error: unknown) => (error instanceof Error ? error.message : "Something went wrong.");

/** What the email shows, always from the live version of the post. */
export function newsletterPost(postId: string): NewsletterPost {
  const row = getDb().select({ slug: posts.slug }).from(posts).where(and(eq(posts.id, postId), eq(posts.status, "published"), lte(posts.publishedAt, new Date()))).get();
  const post = row && getPublishedPost(row.slug);
  if (!post) throw new NewsletterError("Only live posts can be emailed to subscribers.");
  // Covers are WebP, which Outlook can't show. The image optimizer turns them into JPEG for mail apps.
  const cover = post.cover && { url: `${baseUrl()}/_next/image?url=${encodeURIComponent(mediaUrl(post.cover))}&w=1200&q=75`, alt: post.cover.alt };
  return {
    title: post.title, excerpt: post.excerpt || post.seoDescription, url: `${baseUrl()}/blog/${post.slug}`,
    byline: bylineText(loadAuthors().credited(post.authorIds)), cover,
  };
}

function cleanInput(input: { subject: string; note: string }) {
  const subject = safeText(input.subject.replace(/\s+/g, " ").trim()).slice(0, 150);
  if (!subject) throw new NewsletterError("Write a subject.");
  return { subject, note: input.note.trim().slice(0, 2000) };
}

export async function sendTest(to: string, postId: string, input: { subject: string; note: string }) {
  const { subject, note } = cleanInput(input);
  // There's nobody to unsubscribe in a test, so its link goes to the privacy page.
  await sendEmail({ to, subject: `[Test] ${subject}`, ...newsletterEmail(newsletterPost(postId), note, `${baseUrl()}/privacy`) });
}

type SendRow = typeof newsletterSends.$inferSelect;

function update(id: string, values: Partial<SendRow>) {
  getDb().update(newsletterSends).set(values).where(eq(newsletterSends.id, id)).run();
}

/**
 * Emails a post to every active subscriber. `seenSends` is how many sends the person was shown, so
 * a double click, a second tab or another editor can't send the same post twice by accident.
 */
export async function sendNewsletter(userId: string, postId: string, input: { subject: string; note: string; seenSends: number }) {
  if (!broadcastsEnabled()) throw new NewsletterError("Newsletter sending isn’t set up on this server.");
  const { subject, note } = cleanInput(input);
  const email = newsletterEmail(newsletterPost(postId), note, unsubscribePlaceholder);

  // Never send with an outdated list: someone may have unsubscribed.
  let recipients: number;
  try {
    recipients = (await syncWithResend()).active;
  } catch (error) {
    throw new NewsletterError(`Nothing was sent, because the subscriber list couldn’t be checked with Resend: ${reasonOf(error)}`);
  }
  if (!recipients) throw new NewsletterError("There are no active subscribers yet.");

  const id = randomUUID();
  getDb().transaction((tx) => {
    const earlier = tx.select({ status: newsletterSends.status }).from(newsletterSends)
      .where(and(eq(newsletterSends.postId, postId), inArray(newsletterSends.status, ["sending", "sent"]))).all();
    if (earlier.some((row) => row.status === "sending")) throw new NewsletterError("This post is already being sent. Check that send first.");
    if (earlier.length !== input.seenSends) throw new NewsletterError("This post was just sent by someone else. Nothing was sent again.");
    tx.insert(newsletterSends).values({ id, postId, subject, note, recipients, sentBy: userId }).run();
  });

  let broadcastId: string;
  try {
    broadcastId = (await resend<{ id: string }>("POST", "/broadcasts", {
      // Only shown in Resend, which allows 70 characters. The subject itself stays whole.
      name: Array.from(subject).slice(0, 60).join(""), segment_id: process.env.RESEND_SEGMENT_ID, from: process.env.NEWSLETTER_FROM, subject, ...email,
      ...(process.env.NEWSLETTER_REPLY_TO ? { reply_to: process.env.NEWSLETTER_REPLY_TO } : {}),
    })).id;
  } catch (error) {
    // At worst this leaves an unsent draft in Resend.
    update(id, { status: "failed", error: reasonOf(error) });
    throw new NewsletterError(`Nothing was sent. Resend said: ${reasonOf(error)}`);
  }
  update(id, { broadcastId });
  try {
    await resend("POST", `/broadcasts/${broadcastId}/send`, {});
  } catch (error) {
    if (error instanceof ResendError && error.unclear) {
      update(id, { error: reasonOf(error) });
      return getSend(id)!;
    }
    update(id, { status: "failed", error: reasonOf(error) });
    throw new NewsletterError(`Nothing was sent. Resend said: ${reasonOf(error)}`);
  }
  update(id, { status: "sent", sentAt: new Date(), error: "" });
  return getSend(id)!;
}

/** Settles a send whose outcome was unclear by asking Resend what happened to it. */
export async function checkSend(id: string) {
  const row = getSend(id);
  if (row?.status !== "sending") return row;
  // It may still be on its way.
  if (Date.now() - row.createdAt.getTime() < 2 * 60_000) throw new NewsletterError("Give it two minutes, then check again.");
  if (!row.broadcastId) {
    update(id, { status: "failed", error: "It stopped before Resend got it. Nothing was sent." });
    return getSend(id);
  }
  let status: string;
  try {
    status = (await resend<{ status: string }>("GET", `/broadcasts/${row.broadcastId}`)).status;
  } catch (error) {
    throw new NewsletterError(`Couldn’t check with Resend: ${reasonOf(error)}`);
  }
  if (status === "draft" || status === "canceled") update(id, { status: "failed", error: "Resend never sent it." });
  else update(id, { status: "sent", sentAt: row.createdAt, error: "" });
  return getSend(id);
}

export async function refreshStats(id: string) {
  const row = getSend(id);
  if (!row?.broadcastId || row.status !== "sent") throw new NewsletterError("This newsletter wasn’t sent.");
  const total = async (type: string) => (await resendList(`/broadcasts/${row.broadcastId}/recipients?type=${type}`)).length;
  try {
    const stats: SendStats = {
      delivered: await total("delivered"), opened: await total("opened"), clicked: await total("clicked"),
      bounced: await total("bounced"), complained: await total("complained"), unsubscribed: await total("unsubscribed"),
      checkedAt: new Date().toISOString(),
    };
    update(id, { stats });
  } catch (error) {
    throw new NewsletterError(`Couldn’t get the results from Resend: ${reasonOf(error)}`);
  }
}

const getSend = (id: string) => getDb().select().from(newsletterSends).where(eq(newsletterSends.id, id)).get();

/** Newest first, for one post or all of them. */
export function listSends(postId?: string) {
  return getDb()
    .select({
      id: newsletterSends.id, postId: newsletterSends.postId, subject: newsletterSends.subject, status: newsletterSends.status, recipients: newsletterSends.recipients,
      error: newsletterSends.error, stats: newsletterSends.stats, createdAt: newsletterSends.createdAt, sentAt: newsletterSends.sentAt, sentBy: user.name,
    })
    .from(newsletterSends)
    .leftJoin(user, eq(newsletterSends.sentBy, user.id))
    .where(postId ? eq(newsletterSends.postId, postId) : undefined)
    .orderBy(desc(newsletterSends.createdAt))
    .limit(200)
    .all()
    .map((row) => ({ ...row, createdAt: row.createdAt.toISOString(), sentAt: row.sentAt?.toISOString() ?? null }));
}

export type SendView = ReturnType<typeof listSends>[number];
