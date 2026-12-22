/* The newsletter email itself. Shared by the server and the preview in the studio. */

export type NewsletterPost = { title: string; excerpt: string; url: string; byline: string; cover: { url: string; alt: string } | null };

export const escapeHtml = (value: string) => value.replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" })[char]!);

/** Resend fills in {{{placeholders}}}, so braces typed by a person must not look like one. */
const safeHtml = (value: string) => escapeHtml(value).replace(/\{/g, "&#123;");
export const safeText = (value: string) => value.replace(/\{(?=\{)/g, "{ ");

export const unsubscribePlaceholder = "{{{RESEND_UNSUBSCRIBE_URL}}}";

const paragraphs = (value: string) => value.trim().split(/\n\s*\n/).map((text) => text.trim()).filter(Boolean);

/** One column, inline styles and a table-free layout: readable in every mail app, with or without images. */
export function newsletterEmail(post: NewsletterPost, note: string, unsubscribeUrl: string) {
  const p = (text: string, style = "") => `<p style="margin:0 0 14px;font-size:16px;line-height:1.55;${style}">${text}</p>`;
  const link = escapeHtml(post.url);
  const intro = paragraphs(note);
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${safeHtml(post.title)}</title></head><body style="margin:0;padding:24px 12px;background:#f4f5f6;font-family:Arial,Helvetica,sans-serif;color:#1d2329">
<div style="max-width:600px;margin:0 auto;background:#ffffff;border-radius:10px;padding:28px">
${intro.map((text) => p(safeHtml(text).replace(/\n/g, "<br>"))).join("\n")}
${intro.length ? "<hr style=\"margin:22px 0;border:0;border-top:1px solid #e3e6e8\">" : ""}
${post.cover ? `<a href="${link}"><img src="${escapeHtml(post.cover.url)}" alt="${safeHtml(post.cover.alt)}" width="544" style="display:block;width:100%;height:auto;margin:0 0 20px;border:0;border-radius:8px"></a>` : ""}
<h1 style="margin:0 0 8px;font-size:24px;line-height:1.3"><a href="${link}" style="color:#1d2329;text-decoration:none">${safeHtml(post.title)}</a></h1>
${p(`By ${safeHtml(post.byline)}`, "font-size:14px;color:#5d6870")}
${post.excerpt ? p(safeHtml(post.excerpt)) : ""}
<p style="margin:22px 0"><a href="${link}" style="display:inline-block;padding:12px 20px;border-radius:8px;background:#ff8a5b;color:#101418;font-weight:bold;text-decoration:none">Read the post</a></p>
<p style="margin:28px 0 0;font-size:13px;line-height:1.5;color:#5d6870">You get this because you subscribed at awaisarif.tech. Replies reach Awais directly.<br><a href="${escapeHtml(unsubscribeUrl)}" style="color:#5d6870">Unsubscribe</a></p>
</div></body></html>`;
  const text = [
    ...intro.flatMap((part) => [safeText(part), ""]),
    ...(intro.length ? ["---", ""] : []),
    safeText(post.title), `By ${safeText(post.byline)}`, "",
    ...(post.excerpt ? [safeText(post.excerpt), ""] : []),
    `Read the post: ${post.url}`, "",
    "You get this because you subscribed at awaisarif.tech. Replies reach Awais directly.",
    `Unsubscribe: ${unsubscribeUrl}`,
  ].join("\n");
  return { html, text };
}
