"use server";

import { revalidatePath } from "next/cache";
import { removeSubscriber } from "../../lib/newsletter";
import { logAudit } from "../../lib/studio/audit";
import { assertStudioUser, can } from "../../lib/studio/session";

export async function removeSubscriberAction(id: string) {
  const user = await assertStudioUser();
  if (!can.manageUsers(user)) return { ok: false, error: "Only admins can manage the newsletter list." };
  const email = removeSubscriber(String(id));
  if (email) logAudit(user.id, "newsletter.remove", email);
  revalidatePath("/studio/newsletter");
  return { ok: true };
}
