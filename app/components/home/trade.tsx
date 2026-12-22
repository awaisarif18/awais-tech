import Image from "next/image";
import styles from "./home.module.css";
import { ProjectCopy } from "./project-copy";
import { TradeSizes } from "./trade-sizes";

export function Trade() {
  return (
    <section className={styles.trade} aria-labelledby="tradesync-pro-title" data-sky="teal" data-time="21:30">
      <div className={styles.shot} data-drift>
        <Image src="/images/tradesync-pro-cover.webp" alt="Three trading screens wired to one central copier" width={1586} height={992} sizes="(max-width: 800px) 70vh, 100vw" />
      </div>
      <div className={styles.wrap}>
        <ProjectCopy slug="tradesync-pro" />
        <TradeSizes />
      </div>
    </section>
  );
}
