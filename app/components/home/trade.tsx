import styles from "./home.module.css";
import { ProjectCopy } from "./project-copy";
import { TradeStage } from "./trade-stage";

export function Trade() {
  return (
    <section className={styles.trade} aria-labelledby="tradesync-pro-title" data-sky="teal" data-time="21:30">
      <TradeStage><ProjectCopy slug="tradesync-pro" /></TradeStage>
    </section>
  );
}
