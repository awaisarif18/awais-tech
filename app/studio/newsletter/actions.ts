"use server";

import { revalidatePath } from "next/cache";
import { NewsletterError, removeSubscriber } from "../../lib/newsletter";
import { checkSend, listSends, newsletterPost, refreshStats, sendNewsletter, sendTest } from "../../lib/newsletter-send";
import { activeCount, syncWithResend, type SyncReport } from "../../lib/newsletter-sync";
import { ResendError } from "../../lib/resend";
import { logAudit } from "../../lib/studio/audit";
import { assertStudioUser, can, StudioAccessError, type StudioUser } from "../../lib/studio/session";

type Result<T> = ({ ok: true } & T) | { ok: false; error: string };

async function run<T extends object>(allowed: (user: StudioUser) => boolean, work: (user: StudioUser) => Promise<T> | T): Promise<Result<T>> {
  try {
    const user = await assertStudioUser();
    if (!allowed(user)) return { ok: false, error: "Your account can’t do this." };
    const result = await work(user);
    revalidatePath("/studio/newsletter");
    return { ok: true, ...result };
  } catch (error) {
    if (error instanceof NewsletterError) return { ok: false, error: error.message };
    if (error instanceof ResendError) return { ok: false, error: `Resend said: ${error.message}` };
    if (error instanceof StudioAccessError) return { ok: false, error: "You were signed out. Sign in again." };
    console.error("Newsletter action failed", error);
    return { ok: false, error: error instanceof Error && error.message === "The email couldn’t be sent." ? error.message : "Something went wrong on the server." };
  }
}

/* The list: admins only */

export async function removeSubscriberAction(id: string) {
  return run(can.manageUsers, async (user) => {
    const email = await removeSubscriber(String(id));
    if (email) logAudit(user.id, "newsletter.remove", email);
    return {};
  });
}

export async function syncAction(): Promise<Result<{ report: SyncReport }>> {
  return run(can.manageUsers, async (user) => {
    const report = await syncWithResend();
    logAudit(user.id, "newsletter.sync", `${report.active} active`, `${report.added} added, ${report.updated} updated, ${report.unsubscribed} unsubscribed, ${report.removed} removed`);
    return { report };
  });
}

export async function refreshStatsAction(id: string) {
  return run(can.manageUsers, async () => {
    await refreshStats(String(id));
    return {};
  });
}

/* Sending: editors and admins */

/** Fresh details for the panel: the live post, the audience and earlier sends. */
export async function newsletterPanelAction(postId: string) {
  return run(can.publish, (user) => ({ post: newsletterPost(String(postId)), active: activeCount(), sends: listSends(String(postId)), testTo: user.email }));
}

export async function sendTestAction(postId: string, input: { subject: string; note: string }) {
  return run(can.publish, async (user) => {
    const subject = String(input?.subject ?? "");
    await sendTest(user.email, String(postId), { subject, note: String(input?.note ?? "") });
    logAudit(user.id, "newsletter.test", String(postId), subject);
    return {};
  });
}

export async function sendNewsletterAction(postId: string, input: { subject: string; note: string; seenSends: number }) {
  return run(can.publish, async (user) => {
    const row = await sendNewsletter(user.id, String(postId), { subject: String(input?.subject ?? ""), note: String(input?.note ?? ""), seenSends: Number(input?.seenSends) });
    logAudit(user.id, "newsletter.send", String(postId), `${row.recipients} subscribers, ${row.status}`);
    return { sends: listSends(String(postId)) };
  });
}

export async function checkSendAction(id: string, postId: string | null) {
  return run(can.publish, async () => {
    await checkSend(String(id));
    return { sends: postId ? listSends(String(postId)) : [] };
  });
}
