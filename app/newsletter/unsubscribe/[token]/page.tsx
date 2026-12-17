import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import "@fontsource/barlow-semi-condensed/latin-600.css";
import "../../newsletter.css";
import { findByUnsubscribeToken, unsubscribe } from "../../../lib/newsletter";

export const metadata: Metadata = { title: "Unsubscribe", robots: { index: false, follow: false }, referrer: "no-referrer" };

/** A button, not an automatic unsubscribe: link scanners in mail apps open links on their own. */
export default async function UnsubscribePage({ params, searchParams }: { params: Promise<{ token: string }>; searchParams: Promise<{ done?: string }> }) {
  await connection();
  const { token } = await params;
  const { done } = await searchParams;
  const subscriber = findByUnsubscribeToken(token);

  async function confirmUnsubscribe() {
    "use server";
    unsubscribe(token);
    redirect(`/newsletter/unsubscribe/${token}?done=1`);
  }

  return (
    <main className="newsletter-page" id="main">
      <div className="newsletter-card">
        {!subscriber ? (
          <>
            <h1>This link doesn’t work</h1>
            <p>It may be incomplete. Copy the whole link from the email, or reply to any email and ask to be removed.</p>
          </>
        ) : done || subscriber.status === "unsubscribed" ? (
          <>
            <h1>You’re unsubscribed</h1>
            <p>{subscriber.email} won’t get any more emails. Changed your mind? Sign up again at the end of any post.</p>
          </>
        ) : (
          <>
            <h1>Unsubscribe?</h1>
            <p>Stop sending new posts to {subscriber.email}.</p>
            <form action={confirmUnsubscribe}>
              <button className="action action--primary" type="submit">Unsubscribe</button>
            </form>
          </>
        )}
        <p><Link href="/blog">Back to the blog</Link></p>
      </div>
    </main>
  );
}
