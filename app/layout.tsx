import type { Metadata } from "next";
import { Navigation, Visitor } from "./components/navigation";
import { SiteChrome } from "./components/site-chrome";
import { readingScript } from "./blog/reading-script";
import { homeDescription, homeTitle, siteName, siteUrl } from "./content/seo";
import "@fontsource-variable/zalando-sans-expanded/wght.css";
import "@fontsource-variable/source-sans-3/wght.css";
import "./globals.css";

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
        <SiteChrome><Navigation /></SiteChrome>
        {children}
        <SiteChrome><Visitor /></SiteChrome>
      </body>
    </html>
  );
}
