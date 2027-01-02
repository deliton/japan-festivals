import Link from "next/link";
import type { Lang } from "@/lib/dates";
import { DayNight, type Pair } from "../landing/day-night";
import { Phone } from "../landing/phone";
import { HOME } from "./copy";
import styles from "./home.module.css";

export const BAND: Pair = { day: "otori", night: "rinku" };

export function AppBand({ lang, today }: { lang: Lang; today: string }) {
  const words = HOME[lang];
  return (
    <section className={styles.band} data-night="">
      <DayNight {...BAND} today={today} fills="screen" />
      <div className={styles.bandText}>
        <h2>{words.appTitle}</h2>
        <p>{words.appText}</p>
        <Link href={`/${lang}/app`} prefetch={false}>
          {words.appMore}
        </Link>
      </div>
      <Phone screen="calendar" lang={lang} />
    </section>
  );
}
