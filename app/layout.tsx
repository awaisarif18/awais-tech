import type { Metadata } from "next";
import { Navigation } from "./components/navigation";
import { DeferredCubes } from "./components/deferred-cubes";
import { SiteChrome } from "./components/site-chrome";
import { readingScript } from "./blog/reading-script";
import { homeDescription, homeTitle, siteName, siteUrl } from "./content/seo";
import "@fontsource-variable/zalando-sans-expanded/wght.css";
import "@fontsource-variable/source-sans-3/wght.css";
import "./globals.css";
import "./projects.css";
import "./aceternity.css";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: homeTitle,
    template: `%s | ${siteName}`,
  },
  description: homeDescription,
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    // The script below may add an attribute to <html> before React starts.
    <html lang="en" data-scroll-behavior="smooth" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: readingScript }} /></head>
      <body>
        <a className="skip-link" href="#main">Skip to Content</a>
        <SiteChrome exceptHome>
          <div className="site-cubes" aria-hidden="true"><DeferredCubes /></div>
        </SiteChrome>
        <SiteChrome><Navigation /></SiteChrome>
        {children}
      </body>
    </html>
  );
}
