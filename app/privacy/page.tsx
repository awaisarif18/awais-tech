import type { Metadata } from "next";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import "@fontsource/barlow-semi-condensed/latin-600.css";
import "@fontsource-variable/atkinson-hyperlegible-next/wght.css";
import "../blog/blog.css";
import { Footer } from "../components/site";

const updated = new Date("2026-12-23T12:00:00Z");

export const metadata: Metadata = {
  title: "Privacy",
  description: "What awaisarif.tech collects: analytics only with your consent, and your email only if you subscribe to the newsletter.",
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  return (
    <>
      <main className="case-shell" id="main">
        <div className="case-topbar">
          <Link href="/"><ArrowLeft size={17} aria-hidden="true" /> Home</Link>
        </div>
        <header className="case-header">
          <h1>Privacy</h1>
          <p>Short version: no ads, no tracking unless you allow it, and your email only if you subscribe. Updated <time dateTime={updated.toISOString()}>23 December 2026</time>.</p>
        </header>
        <div className="post-body privacy-body">
          <h2>Analytics</h2>
          <p>Google Analytics runs only if you click “Allow Analytics”. It uses cookies to count visits and clicks so I can see which pages are useful. If you decline, or never choose, no analytics code loads. You can change your choice any time with “Analytics Preferences” at the bottom of every page.</p>

          <p>If you allow analytics, this site also adds one to a daily count when you read a blog post. It stores the post, the day and the number. It doesn’t store anything about you, and your browser only remembers which posts it has counted until you close the tab.</p>

          <h2>Light or dark pages</h2>
          <p>If you switch the blog to light mode, your browser remembers that choice. It isn’t sent to the server.</p>

          <h2>The newsletter</h2>
          <p>If you subscribe to get new posts by email, I store your email address, whether you’ve confirmed it, the page you signed up on, and when. Nothing else: no name, no IP address, no tracking pixels added by this site.</p>
          <p>You confirm with a link in a first email, so nobody can sign you up without your say. Every email has a one-click unsubscribe link. Unsubscribing stops all emails at once.</p>
          <p>The list is kept in this site’s own database on a server in Oracle Cloud (Dubai) and is never sold or shared. Emails are sent through <a href="https://resend.com/legal/privacy-policy" rel="noopener noreferrer">Resend</a>, which keeps a copy of the list (your address and whether you’re subscribed) only to deliver them. If a newsletter can’t reach your address, or you mark one as spam, you’re taken off the list.</p>
          <p>To have your email deleted completely, unsubscribe and email me at <a href="mailto:m.awaisarif17@gmail.com">m.awaisarif17@gmail.com</a>.</p>

          <h2>Abuse protection</h2>
          <p>To stop automated abuse, the server counts signup attempts and counted views per network address for up to an hour, in memory only. That count isn’t stored or linked to your email or to what you read.</p>

          <h2>Booking calls and contact</h2>
          <p>“Book a Discovery Call” opens Google Calendar’s booking page, which follows Google’s privacy policy. Emails you send me are handled like any other email.</p>

          <h2>Questions</h2>
          <p>Email <a href="mailto:m.awaisarif17@gmail.com">m.awaisarif17@gmail.com</a>.</p>
        </div>
      </main>
      <Footer />
    </>
  );
}
