import "server-only";

/*
 * Sends email through Resend's HTTP API (no SDK). Turned on by RESEND_API_KEY and
 * NEWSLETTER_FROM in /etc/awais-tech/blog.env. Without them, nothing that sends email is shown.
 * NEWSLETTER_REPLY_TO (optional) is where replies go, since the sending address has no inbox.
 */

export function emailEnabled() {
  return Boolean(process.env.RESEND_API_KEY && process.env.NEWSLETTER_FROM);
}

export type Email = { to: string; subject: string; html: string; text: string; headers?: Record<string, string> };

export async function sendEmail(email: Email) {
  if (!emailEnabled()) throw new Error("Email isn't set up on this server.");
  const response = await fetch(`${process.env.RESEND_API_URL || "https://api.resend.com"}/emails`, {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: process.env.NEWSLETTER_FROM,
      to: [email.to],
      ...(process.env.NEWSLETTER_REPLY_TO ? { reply_to: process.env.NEWSLETTER_REPLY_TO } : {}),
      subject: email.subject,
      html: email.html,
      text: email.text,
      headers: email.headers,
    }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    console.error("Resend refused an email", response.status, detail.slice(0, 300));
    throw new Error("The email couldn’t be sent.");
  }
}

const escapeHtml = (value: string) => value.replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" })[char]!);

/** A plain, readable email: a heading, a few paragraphs and one button. Works in every mail app. */
export function simpleEmail(options: { heading: string; paragraphs: string[]; button?: { label: string; href: string }; footer: string }) {
  const html = `<!doctype html><html><body style="margin:0;padding:24px;background:#f4f5f6;font-family:Arial,Helvetica,sans-serif;color:#1d2329">
<div style="max-width:520px;margin:0 auto;background:#ffffff;border-radius:10px;padding:28px">
<h1 style="margin:0 0 16px;font-size:22px;line-height:1.3">${escapeHtml(options.heading)}</h1>
${options.paragraphs.map((text) => `<p style="margin:0 0 14px;font-size:16px;line-height:1.55">${escapeHtml(text)}</p>`).join("\n")}
${options.button ? `<p style="margin:22px 0"><a href="${escapeHtml(options.button.href)}" style="display:inline-block;padding:12px 20px;border-radius:8px;background:#ff8a5b;color:#101418;font-weight:bold;text-decoration:none">${escapeHtml(options.button.label)}</a></p>` : ""}
<p style="margin:24px 0 0;font-size:13px;line-height:1.5;color:#6b7680">${escapeHtml(options.footer)}</p>
</div></body></html>`;
  const text = [options.heading, "", ...options.paragraphs, ...(options.button ? ["", `${options.button.label}: ${options.button.href}`] : []), "", options.footer].join("\n");
  return { html, text };
}
