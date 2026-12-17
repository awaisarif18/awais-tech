"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getAuth } from "../lib/auth";
import { acceptInvite, acceptReset, TeamError } from "../lib/studio/team";

export type LinkFormState = { error?: string };

function failure(error: unknown): LinkFormState {
  if (error instanceof TeamError) return { error: error.message };
  console.error("Studio link failed", error);
  return { error: "Something went wrong on the server. Try again in a minute." };
}

/** Creates the account from an invite, signs the person in and sends them to set up 2FA. */
export async function acceptInviteAction(token: string, _state: LinkFormState, form: FormData): Promise<LinkFormState> {
  const password = String(form.get("password") ?? "");
  let email: string;
  try {
    ({ email } = await acceptInvite(String(token), { name: String(form.get("name") ?? ""), password, confirm: String(form.get("confirm") ?? "") }));
  } catch (error) {
    return failure(error);
  }
  try {
    await getAuth().api.signInEmail({ body: { email, password }, headers: await headers() });
  } catch {
    redirect("/studio/login?invite=done");
  }
  redirect("/studio/security?welcome=1");
}

export async function acceptResetAction(token: string, _state: LinkFormState, form: FormData): Promise<LinkFormState> {
  try {
    await acceptReset(String(token), { password: String(form.get("password") ?? ""), confirm: String(form.get("confirm") ?? "") });
  } catch (error) {
    return failure(error);
  }
  redirect("/studio/login?reset=done");
}
