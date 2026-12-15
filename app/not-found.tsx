import type { Metadata } from "next";
import "@fontsource/barlow-semi-condensed/latin-600.css";
import "@fontsource-variable/atkinson-hyperlegible-next/wght.css";
import Link from "next/link";
import { Footer } from "./components/site";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <>
      <main className="case-shell" id="main">
        <header className="case-header not-found">
          <p className="case-status">404</p>
          <h1>This page doesn’t exist</h1>
          <p>The link may be old or mistyped. These pages will get you back on track.</p>
          <div className="case-actions">
            <Link href="/" className="action action--primary">Home</Link>
            <Link href="/projects" className="action">Projects</Link>
            <Link href="/forward-deployed-engineer" className="action">What Is a Forward Deployed Engineer?</Link>
          </div>
        </header>
      </main>
      <Footer />
    </>
  );
}
