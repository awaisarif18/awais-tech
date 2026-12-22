import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { and, count, eq } from "drizzle-orm";
import { getDb } from "./db";
import { newsletterSubscribers } from "./db/schema";
import { emailEnabled } from "./email";
import { resend, ResendError, resendList } from "./resend";

/*
 * Keeps the "Blog subscribers" segment in Resend in step with our own list. Our list decides who
 * is subscribed, with one exception: someone who unsubscribes in either place is unsubscribed in both.
 */

type Row = typeof newsletterSubscribers.$inferSelect;
type Contact = { id: string; email: string; unsubscribed: boolean };

const segment = () => process.env.RESEND_SEGMENT_ID ?? "";

/** Newsletters can be sent. Needs a Full access key and the segment, both set by the email credentials script. */
export const broadcastsEnabled = () => emailEnabled() && Boolean(segment());

const contactPath = (idOrEmail: string) => `/contacts/${encodeURIComponent(idOrEmail)}`;

async function missingIsNull<T>(call: Promise<T>) {
  try {
    return await call;
  } catch (error) {
    if (error instanceof ResendError && error.status === 404) return null;
    throw error;
  }
}

function markUnsubscribed(row: Row, reason: Row["unsubscribeReason"], needsSync: boolean) {
  getDb().update(newsletterSubscribers).set({ status: "unsubscribed", unsubscribedAt: new Date(), unsubscribeReason: reason, confirmTokenHash: null, needsSync })
    .where(eq(newsletterSubscribers.id, row.id)).run();
}

/** Only if their status hasn't changed while we were talking to Resend. */
function markSynced(row: Row, contactId: string | null) {
  getDb().update(newsletterSubscribers).set({ needsSync: false, resendContactId: contactId })
    .where(and(eq(newsletterSubscribers.id, row.id), eq(newsletterSubscribers.status, row.status))).run();
}

type Outcome = "added" | "updated" | "unsubscribed" | "same";

/** Makes one person's contact in Resend match our list. */
async function push(row: Row): Promise<Outcome> {
  const contact = await missingIsNull(resend<Contact>("GET", contactPath(row.email)));
  if (row.status !== "active") {
    if (contact && !contact.unsubscribed) await resend("PATCH", contactPath(contact.id), { unsubscribed: true });
    markSynced(row, contact?.id ?? null);
    return contact && !contact.unsubscribed ? "updated" : "same";
  }
  if (!contact) {
    const created = await resend<{ id: string }>("POST", "/contacts", { email: row.email, unsubscribed: false, segments: [{ id: segment() }] });
    markSynced(row, created.id);
    return "added";
  }
  // Unsubscribed there, and not because we're still waiting to tell Resend they confirmed again.
  if (contact.unsubscribed && !row.needsSync) {
    markUnsubscribed(row, "resend", false);
    return "unsubscribed";
  }
  if (contact.unsubscribed) await resend("PATCH", contactPath(contact.id), { unsubscribed: false });
  const memberOf = await resendList<{ id: string }>(`${contactPath(contact.id)}/segments`);
  const inSegment = memberOf.some((item) => item.id === segment());
  if (!inSegment) await resend("POST", `${contactPath(contact.id)}/segments/${segment()}`);
  markSynced(row, contact.id);
  return inSegment ? "updated" : "added";
}

const load = (id: string) => getDb().select().from(newsletterSubscribers).where(eq(newsletterSubscribers.id, id)).get();

/** Tells Resend in the background. If it fails, the next sync picks it up. */
export function pushSoon(id: string) {
  const row = load(id);
  if (!row || !broadcastsEnabled()) return;
  void push(row).catch((error) => console.error("Couldn't update a newsletter contact in Resend", error instanceof Error ? error.message : error));
}

export async function deleteContact(email: string) {
  if (broadcastsEnabled()) await missingIsNull(resend("DELETE", contactPath(email)));
}

export function activeCount() {
  return getDb().select({ n: count() }).from(newsletterSubscribers).where(eq(newsletterSubscribers.status, "active")).get()?.n ?? 0;
}

export type SyncReport = { active: number; added: number; updated: number; unsubscribed: number; removed: number };

let running: Promise<SyncReport> | null = null;

/** Compares the whole list with Resend and fixes every difference. Throws if anything couldn't be fixed. */
export function syncWithResend() {
  running ??= sync().finally(() => {
    running = null;
  });
  return running;
}

async function sync(): Promise<SyncReport> {
  const report: SyncReport = { active: 0, added: 0, updated: 0, unsubscribed: 0, removed: 0 };
  const contacts = new Map((await resendList<Contact>(`/contacts?segment_id=${segment()}`)).map((contact) => [contact.email.toLowerCase(), contact]));
  for (const row of getDb().select().from(newsletterSubscribers).all()) {
    const contact = contacts.get(row.email);
    contacts.delete(row.email);
    const matches = contact ? !row.needsSync && contact.unsubscribed === (row.status !== "active") : row.status !== "active" && !row.resendContactId;
    if (matches) continue;
    const outcome = await push(row);
    if (outcome !== "same") report[outcome] += 1;
  }
  // Nobody gets newsletters without confirming here first.
  for (const stranger of contacts.values()) {
    await missingIsNull(resend("DELETE", `${contactPath(stranger.id)}/segments/${segment()}`));
    report.removed += 1;
  }
  report.active = activeCount();
  return report;
}

/* Webhook */

/** Checks Resend's (Svix) signature: HMAC-SHA256 over "id.timestamp.body", at most 5 minutes old. */
export function validSignature(headers: Headers, body: string) {
  const secret = process.env.RESEND_WEBHOOK_SECRET;
  const id = headers.get("svix-id");
  const timestamp = headers.get("svix-timestamp");
  const signatures = headers.get("svix-signature");
  if (!secret || !id || !timestamp || !signatures) return false;
  if (!(Math.abs(Date.now() / 1000 - Number(timestamp)) <= 300)) return false;
  const expected = createHmac("sha256", Buffer.from(secret.replace(/^whsec_/, ""), "base64")).update(`${id}.${timestamp}.${body}`).digest();
  return signatures.split(" ").some((item) => {
    const [version, value] = item.split(",");
    const given = Buffer.from(value ?? "", "base64");
    return version === "v1" && given.length === expected.length && timingSafeEqual(given, expected);
  });
}

type WebhookEvent = {
  type?: string;
  created_at?: string;
  data?: { email?: string; unsubscribed?: boolean; to?: string[]; bounce?: { type?: string } };
};

/** People who unsubscribed in a newsletter, dead addresses and spam complaints leave our list too. */
export function handleWebhook(event: WebhookEvent) {
  const { type, data } = event;
  let reason: Row["unsubscribeReason"] = "";
  let emails: string[] = [];
  if ((type === "contact.updated" && data?.unsubscribed === true) || type === "contact.deleted") [reason, emails] = ["resend", [data?.email ?? ""]];
  if (type === "email.bounced" && data?.bounce?.type === "Permanent") [reason, emails] = ["bounced", data.to ?? []];
  if (type === "email.complained") [reason, emails] = ["complained", data?.to ?? []];
  if (!reason) return;
  const at = Date.parse(event.created_at ?? "") || Date.now();
  for (const email of emails) {
    const row = getDb().select().from(newsletterSubscribers).where(eq(newsletterSubscribers.email, String(email).trim().toLowerCase())).get();
    // Resend repeats events for hours. One from before they confirmed again is out of date.
    if (row?.status !== "active" || (row.confirmedAt && row.confirmedAt.getTime() >= at)) continue;
    markUnsubscribed(row, reason, reason !== "resend");
    if (reason !== "resend") pushSoon(row.id);
  }
}
