import type { Lang } from "@/lib/dates";
import { ERRORS } from "./copy";
import styles from "./errors.module.css";

export function WaysBack({ lang }: { lang: Lang }) {
  const words = ERRORS[lang];
  return (
    <p className={styles.links}>
      <a href={`/${lang}/list`}>{words.list}</a>
      <a href={`/${lang}/areas`}>{words.areas}</a>
      <a href={`/${lang}`}>{words.home}</a>
    </p>
  );
}
