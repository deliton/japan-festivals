import Link from "next/link";
import type { Lang } from "@/lib/dates";
import { DayNight, type Pair } from "../landing/day-night";
import { Phone } from "../landing/phone";
import { APP } from "./copy";
import styles from "./hero.module.css";

export const APP_HERO: Pair = { day: "castle", night: "tsukuno" };

export function AppHero({ lang, today }: { lang: Lang; today: string }) {
  const words = APP[lang];
  return (
    <div className={styles.hero} data-night="">
      <DayNight {...APP_HERO} today={today} fills="screen" first />
      <div className={styles.words}>
        <h1>
          <span className={styles.product}>{words.product}</span>
          {words.headline.map((line) => (
            <span key={line} className={styles.line}>
              {line}
              {lang === "en" && " "}
            </span>
          ))}
        </h1>
        <p className={styles.lead}>{words.lead}</p>
        <ul className={styles.status}>
          <li>{words.status.iphone}</li>
          <li>{words.status.android}</li>
        </ul>
        <Link href={`/${lang}`}>{words.site}</Link>
      </div>
      <Phone screen="calendar" lang={lang} first />
    </div>
  );
}
