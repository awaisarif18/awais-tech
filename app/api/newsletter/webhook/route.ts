import { handleWebhook, validSignature } from "../../../lib/newsletter-sync";

/** Resend reports unsubscribes, bounces and spam complaints here. It tries again after any error. */
export async function POST(request: Request) {
  if (!process.env.RESEND_WEBHOOK_SECRET) return new Response("Not found", { status: 404 });
  if (Number(request.headers.get("content-length") ?? 0) > 256 * 1024) return new Response("Too large", { status: 413 });
  // The signature covers the exact bytes, so read the text before parsing it.
  const body = await request.text();
  if (!validSignature(request.headers, body)) return new Response("Invalid signature", { status: 401 });
  handleWebhook(JSON.parse(body));
  return new Response("OK");
}
