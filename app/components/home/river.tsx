import Image from "next/image";
import styles from "./home.module.css";
import { ProjectCopy } from "./project-copy";

export function River() {
  return (
    <section className={styles.river} aria-labelledby="pakistan-north-travel-ai-title" data-sky="blue" data-time="19:10">
      <div className={styles.shot} data-drift>
        <Image src="/images/home/river.webp" alt="A turquoise river running through a rocky mountain valley" width={1440} height={960} sizes="(max-width: 800px) 60vh, 100vw" />
      </div>
      <div className={styles.wrap}>
        {/* The next scene shows the result, one light for each question. */}
        <ProjectCopy slug="pakistan-north-travel-ai" result={false} />
        <div className={styles.answer}>
          <p>Where can I refuel before Khunjerab?</p>
          <p className={styles.reply}>Refuel at Sost.</p>
          <p className={styles.cite}>Travel guide, PDF pages 6–8</p>
        </div>
      </div>
    </section>
  );
}
