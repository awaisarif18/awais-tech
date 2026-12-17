import { unsubscribe, unsubscribeUrl } from "../../../../lib/newsletter";

/** One-click unsubscribe from mail apps (RFC 8058). */
export async function POST(_request: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  unsubscribe(token);
  return new Response("Unsubscribed.", { status: 200, headers: { "Content-Type": "text/plain; charset=utf-8" } });
}

/** Someone opened the address in a browser: send them to the page with a button. */
export async function GET(_request: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  return Response.redirect(unsubscribeUrl(token), 303);
}
