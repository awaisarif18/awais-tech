import type { Metadata } from "next";
import Link from "next/link";
import night from "./components/night/night.module.css";
import { Footer } from "./components/site";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <>
      <main id="main" className={night.page} data-hour="blog">
        <header className={`${night.wrap} ${night.head}`}>
          <p className={night.proof}>404</p>
          <h1>This page doesn’t exist</h1>
          <p className={night.lede}>The link may be old or mistyped. These pages will get you back on track.</p>
          <p className={night.links}>
            <Link href="/" className={night.button}>Home</Link>
            <Link href="/projects">Projects</Link>
            <Link href="/blog">Blog</Link>
            <Link href="/forward-deployed-engineer">What Is a Forward Deployed Engineer?</Link>
          </p>
        </header>
      </main>
      <Footer />
    </>
  );
}
