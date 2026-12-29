import type { Metadata } from "next";
import { BuildLab } from "./components/home/build-lab";
import { Clinic } from "./components/home/clinic";
import { Experience } from "./components/home/experience";
import { Hero } from "./components/home/hero";
import styles from "./components/home/home.module.css";
import { NightSky } from "./components/home/night-sky";
import { Posts } from "./components/home/posts";
import { Questions } from "./components/home/questions";
import { River } from "./components/home/river";
import { Services } from "./components/home/services";
import { Sunrise } from "./components/home/sunrise";
import { Survey } from "./components/home/survey";
import { Theatre } from "./components/home/theatre";
import { Trade } from "./components/home/trade";
import { Trail } from "./components/home/trail";
import { Valley } from "./components/home/valley";
import { JsonLd } from "./components/json-ld";
import { Footer } from "./components/site";
import { socialLinks } from "./content/profile";
import { homeDescription, homeImage, homeTitle, personId, role, services, siteName, siteUrl } from "./content/seo";

/** Prebuilt, then refreshed on visits every 5 minutes at most, so scheduled posts appear. */
export const revalidate = 300;

export const metadata: Metadata = {
  alternates: { canonical: `${siteUrl}/` },
  openGraph: {
    type: "website",
    url: `${siteUrl}/`,
    siteName,
    title: homeTitle,
    description: homeDescription,
    images: [{ url: homeImage, alt: "Awais Arif looking out over mountains at sunset" }],
  },
  twitter: { card: "summary_large_image" },
};

const homeSchema = {
  "@context": "https://schema.org",
  "@graph": [
    { "@type": "WebSite", "@id": `${siteUrl}/#website`, url: `${siteUrl}/`, name: siteName, publisher: { "@id": personId } },
    {
      "@type": "Person",
      "@id": personId,
      name: siteName,
      jobTitle: role,
      url: `${siteUrl}/`,
      image: `${siteUrl}/images/field-portrait.webp`,
      address: { "@type": "PostalAddress", addressLocality: "Lahore", addressCountry: "PK" },
      description: homeDescription,
      sameAs: socialLinks.filter(({ href }) => href.startsWith("https://")).map(({ href }) => href),
    },
    ...services.map(({ id, name, description, link }) => ({
      "@type": "Service",
      "@id": `${siteUrl}/#${id}`,
      url: `${siteUrl}${link?.href ?? `/#${id}`}`,
      name,
      description,
      provider: { "@id": personId },
    })),
  ],
};

/** One night, from sunset to sunrise. docs/homepage.md explains how the scenes work together. */
export default function Home() {
  return (
    <>
      <JsonLd data={homeSchema} />
      <div className={styles.page}>
        <NightSky />
        <main id="main">
          <Hero />
          <Survey />
          <River />
          <Valley />
          <Theatre />
          <Clinic />
          <Trade />
          <BuildLab />
          <Services />
          <Trail />
          <Experience />
          <Posts />
          <Questions />
          <Sunrise />
        </main>
        <div className={styles.ground}><Footer /></div>
      </div>
    </>
  );
}
