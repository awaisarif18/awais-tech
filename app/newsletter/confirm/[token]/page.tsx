import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import "@fontsource/barlow-semi-condensed/latin-600.css";
import "../../newsletter.css";
import { confirm } from "../../../lib/newsletter";

export const metadata: Metadata = { title: "Subscription", robots: { index: false, follow: false } };

export default async function ConfirmPage({ params }: { params: Promise<{ token: string }> }) {
  await connection();
  const { token } = await params;
  const email = confirm(token);
  return (
    <main className="newsletter-page" id="main">
      <div className="newsletter-card">
        {email ? (
          <>
            <h1>You’re subscribed</h1>
            <p>New posts will arrive at {email}. Every email has a one-click unsubscribe link.</p>
          </>
        ) : (
          <>
            <h1>This link doesn’t work</h1>
            <p>It has expired (links last 7 days), was already used, or was replaced by a newer one. Sign up again at the end of any post to get a fresh link.</p>
          </>
        )}
        <p><Link className="action action--primary" href="/blog">Read the blog</Link></p>
      </div>
    </main>
  );
}
