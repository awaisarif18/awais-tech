import Link from "next/link";
import { faqQuestions } from "../../content/faq";
import styles from "./home.module.css";

export function Questions() {
  return (
    <section className={styles.faq} id="faq" aria-labelledby="faq-title" data-sky="first" data-time="06:40">
      <div className={styles.wrap}>
        <h2 id="faq-title">Questions Before You Book</h2>
        <div>
          {faqQuestions.map(({ question, answer, link }) => (
            <details key={question} name="portfolio-faq">
              <summary>{question}</summary>
              <p>{answer}{link && <> <Link href={link.href}>{link.label}</Link></>}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
