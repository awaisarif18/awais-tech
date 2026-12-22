import Image from "next/image";
import { appointmentUrl } from "../../content/profile";
import { role } from "../../content/seo";
import styles from "./home.module.css";

// The photo is wider than the screen: at least 100vw, and 1.5 times the screen's height.
// Phones only show a narrow part of it, so they get a smaller file.
const sizes = "(max-width: 800px) 75vh, max(100vw, 150vh)";

/** Sunset. The cut-out is the same photo at the same size, so it lines up with him exactly. */
export function Hero() {
  return (
    <header className={styles.hero} data-scene="hero" data-sky="dusk" data-time="17:12">
      <div className={styles.photo}>
        <Image src="/images/home/dusk.webp" alt="Awais faces a mountain ridge at sunset" width={2400} height={1600} sizes={sizes} loading="eager" fetchPriority="high" />
        <i className={styles.glow} />
      </div>
      <h1><span className={styles.first}>Awais</span>{" "}<span className={styles.last}>Arif</span></h1>
      <div className={`${styles.photo} ${styles.front}`}>
        <Image src="/images/home/awais.webp" alt="" width={2400} height={1600} sizes={sizes} loading="eager" />
      </div>
      <div className={styles.intro}>
        <p className={styles.role}>{role}</p>
        <p>I work alongside your team to build the AI tools and automations it needs, and I test them on your real work before you rely on them.</p>
        <p className={styles.actions}>
          <a className={styles.button} href={appointmentUrl}>Book a Discovery Call</a>
          <a href="#projects">View Projects</a>
        </p>
      </div>
    </header>
  );
}
