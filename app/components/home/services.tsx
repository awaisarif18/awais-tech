import Link from "next/link";
import { services } from "../../content/seo";
import styles from "./home.module.css";

/** The ids are used by the structured data, so links to a single service land on its row. */
export function Services() {
  return (
    <section className={styles.services} id="services" aria-labelledby="services-title" data-sky="deep" data-time="01:40">
      <div className={styles.wrap}>
        <h2 id="services-title">What I Can Build for You</h2>
        <ul>
          {services.map(({ id, name, summary, proof, link }) => (
            <li key={id} id={id}>
              <h3>{link ? <Link href={link.href}>{name}</Link> : name}</h3>
              <div>
                <p>{summary}</p>
                <p className={styles.proof}>{proof}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
