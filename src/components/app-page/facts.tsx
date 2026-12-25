import type { Lang } from "@/lib/dates";
import { CAPTURED } from "../landing/phone";
import { LandingSection } from "../landing/section";
import { APP } from "./copy";
import styles from "./facts.module.css";

export function Facts({ lang }: { lang: Lang }) {
  const words = APP[lang];
  return (
    <LandingSection title={words.easy}>
      <ul className={styles.facts}>
        {words.facts.map(({ title, text }) => (
          <li key={title}>
            <h3>{title}</h3>
            <p>{text}</p>
          </li>
        ))}
      </ul>
      {CAPTURED.length > 0 && <p className={styles.note}>{words.screens}</p>}
    </LandingSection>
  );
}
