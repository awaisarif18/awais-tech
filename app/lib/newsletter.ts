import "server-only";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { desc, eq, sql } from "drizzle-orm";
import { siteUrl } from "../content/seo";
import { getDb } from "./db";
import { newsletterSubscribers } from "./db/schema";
import { emailEnabled, sendEmail, simpleEmail } from "./email";
import { deleteContact, pushSoon } from "./newsletter-sync";

export class NewsletterError extends Error {}

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const hash = (token: string) => createHash("sha256").update(token).digest("hex");
const token = (bytes: number) => randomBytes(bytes).toString("base64url");
const baseUrl = () => (process.env.BETTER_AUTH_URL ?? siteUrl).replace(/\/$/, "");
const confirmLifetime = 7 * 24 * 60 * 60 * 1000;
const resendGap = 5 * 60 * 1000;

export const newsletterEnabled = emailEnabled;

/** The page people open from an email. */
export const unsubscribeUrl = (unsubscribeToken: string) => `${baseUrl()}/newsletter/unsubscribe/${unsubscribeToken}`;
/** Mail apps POST here for one-click unsubscribe (the List-Unsubscribe header). */
export const oneClickUnsubscribeUrl = (unsubscribeToken: string) => `${baseUrl()}/api/newsletter/unsubscribe/${unsubscribeToken}`;

async function sendConfirmation(email: string, confirmToken: string, unsubscribeToken: string) {
  const link = `${baseUrl()}/newsletter/confirm/${confirmToken}`;
  const { html, text } = simpleEmail({
    heading: "Confirm your subscription",
    paragraphs: [
      "You asked to get new posts from Awais Arif’s blog by email: practical notes on AI tools, RAG and automation.",
      "Click the button to confirm. If you didn’t ask for this, ignore this email and nothing happens.",
    ],
    button: { label: "Confirm subscription", href: link },
    footer: "The link works for 7 days. You can unsubscribe from any email with one click.",
  });
  await sendEmail({
    to: email,
    subject: "Confirm your subscription to Awais Arif’s blog",
    html,
    text,
    headers: { "List-Unsubscribe": `<${oneClickUnsubscribeUrl(unsubscribeToken)}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" },
  });
}

/**
 * Starts a double opt-in. The answer is the same whether or not the email is already on the list,
 * so the form never reveals who subscribes.
 */
export async function subscribe(rawEmail: string, source: string) {
  if (!emailEnabled()) throw new NewsletterError("The newsletter isn’t open yet.");
  const email = rawEmail.trim().toLowerCase();
  if (email.length > 254 || !emailPattern.test(email)) throw new NewsletterError("Enter a valid email address.");
  const db = getDb();
  const existing = db.select().from(newsletterSubscribers).where(eq(newsletterSubscribers.email, email)).get();
  if (existing?.status === "active") return;
  if (existing?.status === "pending" && existing.confirmSentAt && Date.now() - existing.confirmSentAt.getTime() < resendGap) return;

  const confirmToken = token(32);
  const unsubscribeToken = existing?.unsubscribeToken ?? token(24);
  const values = { status: "pending" as const, confirmTokenHash: hash(confirmToken), confirmSentAt: new Date(), unsubscribedAt: null, source: source.slice(0, 200) };
  if (existing) db.update(newsletterSubscribers).set(values).where(eq(newsletterSubscribers.id, existing.id)).run();
  else db.insert(newsletterSubscribers).values({ id: randomUUID(), email, unsubscribeToken, ...values }).run();
  await sendConfirmation(email, confirmToken, unsubscribeToken);
}

/** Confirms a pending subscription. Returns the email, or null if the link is invalid or expired. */
export function confirm(confirmToken: string) {
  if (!/^[A-Za-z0-9_-]{30,60}$/.test(confirmToken)) return null;
  const db = getDb();
  const row = db.select().from(newsletterSubscribers).where(eq(newsletterSubscribers.confirmTokenHash, hash(confirmToken))).get();
  if (!row || row.status !== "pending" || !row.confirmSentAt || Date.now() - row.confirmSentAt.getTime() > confirmLifetime) return null;
  db.update(newsletterSubscribers).set({
    status: "active", confirmedAt: new Date(), confirmTokenHash: null, unsubscribedAt: null, unsubscribeReason: "", needsSync: true,
  }).where(eq(newsletterSubscribers.id, row.id)).run();
  pushSoon(row.id);
  return row.email;
}

export function findByUnsubscribeToken(unsubscribeToken: string) {
  if (!/^[A-Za-z0-9_-]{20,60}$/.test(unsubscribeToken)) return null;
  return getDb().select().from(newsletterSubscribers).where(eq(newsletterSubscribers.unsubscribeToken, unsubscribeToken)).get() ?? null;
}

export function unsubscribe(unsubscribeToken: string) {
  const row = findByUnsubscribeToken(unsubscribeToken);
  if (!row) return null;
  if (row.status !== "unsubscribed") {
    getDb().update(newsletterSubscribers).set({
      status: "unsubscribed", unsubscribedAt: new Date(), unsubscribeReason: "link", confirmTokenHash: null, needsSync: true,
    }).where(eq(newsletterSubscribers.id, row.id)).run();
    pushSoon(row.id);
  }
  return row.email;
}

/* Studio */

export function listSubscribers() {
  return getDb().select({
    id: newsletterSubscribers.id, email: newsletterSubscribers.email, status: newsletterSubscribers.status, source: newsletterSubscribers.source, reason: newsletterSubscribers.unsubscribeReason,
    createdAt: newsletterSubscribers.createdAt, confirmedAt: newsletterSubscribers.confirmedAt, unsubscribedAt: newsletterSubscribers.unsubscribedAt,
  }).from(newsletterSubscribers).orderBy(desc(newsletterSubscribers.createdAt)).all();
}

export function subscriberCounts() {
  const rows = getDb().select({ status: newsletterSubscribers.status, n: sql<number>`count(*)` }).from(newsletterSubscribers).groupBy(newsletterSubscribers.status).all();
  const counts = { pending: 0, active: 0, unsubscribed: 0 };
  for (const row of rows) counts[row.status] = row.n;
  return counts;
}

/** Deletes someone from Resend first, so a failure there never leaves a forgotten copy behind. */
export async function removeSubscriber(id: string) {
  const row = getDb().select().from(newsletterSubscribers).where(eq(newsletterSubscribers.id, id)).get();
  if (row) await deleteContact(row.email);
  if (row) getDb().delete(newsletterSubscribers).where(eq(newsletterSubscribers.id, id)).run();
  return row?.email ?? null;
}
