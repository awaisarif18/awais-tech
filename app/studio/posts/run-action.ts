import "server-only";
import { PostError } from "../../lib/blog/posts";
import { StudioAccessError } from "../../lib/studio/session";
import type { ActionResult } from "./action-result";

/** Turns what a studio action throws into a message the editor can show. */
export async function run<T extends object>(work: () => T | Promise<T>): Promise<ActionResult<T>> {
  try {
    return { ok: true, ...(await work()) };
  } catch (error) {
    if (error instanceof StudioAccessError) return { ok: false, error: "You were signed out. Sign in again in another tab, then save.", signedOut: true, retry: true };
    if (error instanceof PostError) return { ok: false, error: error.message, conflict: error.code === "conflict" };
    console.error("Studio action failed", error);
    return { ok: false, error: "Something went wrong on the server. Your changes are still in this tab.", retry: true };
  }
}
