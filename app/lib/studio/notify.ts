import "server-only";
import { and, eq, inArray, isNull, ne, or } from "drizzle-orm";
import { siteUrl } from "../../content/seo";
import { getDb } from "../db";
import { posts, user } from "../db/schema";
import { emailEnabled, sendEmail, simpleEmail } from "../email";
import type { StudioUser } from "./session";

/*
 * Studio emails. They come from studio@ on the newsletter's domain (or STUDIO_FROM), so they
 * don't look like newsletters. They're a convenience: a failed email never blocks the action.
 */

const baseUrl = () => (process.env.BETTER_AUTH_URL ?? siteUrl).replace(/\/$/, "");

function studioFrom() {
  const domain = process.env.NEWSLETTER_FROM?.match(/@([^\s>]+)/)?.[1];
  return process.env.STUDIO_FROM || (domain ? `Awais Arif Studio <studio@${domain}>` : undefined);
}

type Message = Parameters<typeof simpleEmail>[0] & { to: string; subject: string };

async function send({ to, subject, ...content }: Message) {
  if (!emailEnabled()) return false;
  try {
    await sendEmail({ to, subject, from: studioFrom(), ...simpleEmail(content) });
    return true;
  } catch {
    return false; // Already logged by sendEmail.
  }
}

const footer = "Sent by the studio at awaisarif.tech because you have an account there.";

export function emailInvite(input: { to: string; name: string; role: string; url: string; invitedBy: string }) {
  return send({
    to: input.to,
    subject: `${input.invitedBy} invited you to write on awaisarif.tech`,
    heading: "You’re invited to the studio",
    paragraphs: [
      `Hi ${input.name}, ${input.invitedBy} invited you to join the blog studio as ${input.role === "writer" ? "a writer" : `an ${input.role}`}.`,
      "Use the button to choose a password and set up two-step sign-in. You’ll need an authenticator app on your phone.",
    ],
    button: { label: "Accept the invite", href: input.url },
    footer: "The link works once, for 7 days. If you weren’t expecting this, ignore this email.",
  });
}

export function emailReset(input: { to: string; name: string; url: string }) {
  return send({
    to: input.to,
    subject: "Reset your studio password",
    heading: "Reset your password",
    paragraphs: [`Hi ${input.name}, an admin made you a link to set a new password for the studio at awaisarif.tech.`, "Setting a new password signs you out everywhere."],
    button: { label: "Set a new password", href: input.url },
    footer: "The link works once, for 24 hours. If you didn’t ask for this, tell the site owner.",
  });
}

const active = or(isNull(user.banned), eq(user.banned, false));

function postFor(id: string) {
  const post = getDb().select({ title: posts.title, authorId: posts.authorId, slug: posts.slug, publishedAt: posts.publishedAt }).from(posts).where(eq(posts.id, id)).get();
  return post && { ...post, title: post.title || "Untitled", url: `${baseUrl()}/studio/posts/${id}` };
}

/** Tells every editor and admin, except the person who submitted it. */
export async function notifyReview(postId: string, by: StudioUser, note: string) {
  const post = postFor(postId);
  if (!post || !emailEnabled()) return;
  const people = getDb().select({ email: user.email }).from(user).where(and(inArray(user.role, ["admin", "editor"]), ne(user.id, by.id), active)).all();
  for (const person of people) {
    await send({
      to: person.email,
      subject: `Ready for review: ${post.title}`,
      heading: "A post is ready for review",
      paragraphs: [`${by.name} submitted “${post.title}”.`, ...(note.trim() ? [`Their note: ${note.trim()}`] : [])],
      button: { label: "Open the post", href: post.url },
      footer,
    });
  }
}

/** Tells the writer what happened to their post, unless they did it themselves. */
export async function notifyWriter(postId: string, by: StudioUser, event: { kind: "changes"; note: string; comments: number } | { kind: "published" }) {
  const post = postFor(postId);
  if (!post?.authorId || post.authorId === by.id || !emailEnabled()) return;
  const writer = getDb().select({ email: user.email }).from(user).where(and(eq(user.id, post.authorId), active)).get();
  if (!writer) return;
  if (event.kind === "changes") {
    await send({
      to: writer.email,
      subject: `Changes requested: ${post.title}`,
      heading: "Your post needs a few changes",
      paragraphs: [
        event.note.trim() ? `${by.name} sent back “${post.title}” with this note:` : `${by.name} sent back “${post.title}”.`,
        ...(event.note.trim() ? [event.note.trim()] : []),
        ...(event.comments ? [event.comments === 1 ? "There’s 1 open comment in the post." : `There are ${event.comments} open comments in the post.`] : []),
      ],
      button: { label: "Open the post", href: post.url },
      footer,
    });
    return;
  }
  const scheduled = post.publishedAt && post.publishedAt > new Date();
  const when = scheduled && post.publishedAt!.toLocaleString("en-GB", { dateStyle: "long", timeStyle: "short", timeZone: "UTC" });
  await send({
    to: writer.email,
    subject: `${scheduled ? "Scheduled" : "Published"}: ${post.title}`,
    heading: scheduled ? "Your post is scheduled" : "Your post is live",
    paragraphs: [scheduled ? `${by.name} scheduled “${post.title}” for ${when} (UTC).` : `${by.name} published “${post.title}”.`],
    button: scheduled ? { label: "Open the post", href: post.url } : { label: "Read it on the blog", href: `${baseUrl()}/blog/${post.slug}` },
    footer,
  });
}
