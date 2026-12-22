export type ActionResult<T = object> = ({ ok: true } & T) | { ok: false; error: string; conflict?: boolean; signedOut?: boolean; /** Trying again later may work: the post itself wasn’t refused. */ retry?: boolean };

/** Runs a server action. A lost connection becomes an ordinary failed result instead of an exception. */
export async function reach<T>(work: () => Promise<ActionResult<T>>): Promise<ActionResult<T>> {
  try {
    return await work();
  } catch {
    return { ok: false, retry: true, error: "The server can’t be reached, so this isn’t saved. If this lasts, reload the page." };
  }
}
