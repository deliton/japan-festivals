import type { Lang } from "@/lib/dates";
import { FORMS } from "./copy";
import styles from "./forms.module.css";

export function Removal({ lang }: { lang: Lang }) {
  const words = FORMS[lang];
  return (
    <section className={styles.removal}>
      <h2>{words.removal}</h2>
      <p>{words.removalText}</p>
      <p>
        <mark>{words.removalContact}</mark>
      </p>
    </section>
  );
}
