import Link from "next/link";
import type { TextCredit } from "@/app/_data/sources";
import type { Lang } from "@/lib/dates";
import { eventName } from "@/lib/text";
import { eventPath } from "@/lib/site";
import { SOURCES } from "./copy";
import styles from "./sources.module.css";

export function TextList({ texts, lang }: { texts: readonly TextCredit[]; lang: Lang }) {
  const words = SOURCES[lang];
  const colon = lang === "ja" ? "：" : ": ";
  return (
    <ul className={styles.sources}>
      {texts.map((text) => (
        <li key={text.id}>
          <b>
            <Link href={eventPath(text.event, lang)} prefetch={false}>
              {eventName(text.event, lang)}
            </Link>
          </b>
          <span>
            {words.source}
            {colon}
            <a href={text.source_url} rel="noopener">
              {text.source_name}
            </a>
          </span>
          <span className={styles.muted}>
            {words.licence}
            {colon}
            <a href={text.licence_url} rel="license noopener">
              {text.licence}
            </a>
            {lang === "ja" ? "・" : " · "}
            {text.origin === "adapted" ? words.adapted : words.copied}
            {lang === "ja" ? "・" : " · "}
            {words.languages[text.lang]}
          </span>
        </li>
      ))}
    </ul>
  );
}
