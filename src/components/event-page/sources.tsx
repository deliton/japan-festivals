import type { Lang } from "@/lib/dates";
import { EVENT_PAGE } from "./copy";
import { calendarDay } from "./dates";
import styles from "./page.module.css";
import type { PageDetail } from "./types";

const CC_BY = "https://creativecommons.org/licenses/by/4.0/";

export function SourceList({ sources, lang }: { sources: PageDetail["sources"]; lang: Lang }) {
  const words = EVENT_PAGE[lang];
  return (
    <ul className={styles.sources}>
      {sources.map((source) => (
        <li key={source.url}>
          <a href={source.url} rel="nofollow noopener">
            {lang === "ja" ? source.name_ja : source.name_en}
          </a>
          <span>
            {words.checked}
            {calendarDay(source.checked_on, lang)}
          </span>
          {source.terms === "CC-BY-4.0" && (
            <span>
              <span lang="ja">{source.attribution}</span> (
              <a href={CC_BY} rel="license noopener">
                CC BY 4.0
              </a>
              )
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}
