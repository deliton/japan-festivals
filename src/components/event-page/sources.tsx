import type { Lang } from "@/lib/dates";
import { TERMS } from "../sources/copy";
import { EVENT_PAGE } from "./copy";
import { calendarDay } from "./dates";
import styles from "./page.module.css";
import type { EventDetail } from "@/lib/types";

function Credit({ attribution, terms }: Pick<EventDetail["sources"][number], "attribution" | "terms">) {
  const licence = TERMS[terms];
  if (!licence) return null;
  return (
    <span>
      <span lang="ja">{attribution}</span> (
      <a href={licence.url} rel="license noopener">
        {licence.name}
      </a>
      )
    </span>
  );
}

export function SourceList({ sources, lang }: { sources: EventDetail["sources"]; lang: Lang }) {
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
          <Credit attribution={source.attribution} terms={source.terms} />
        </li>
      ))}
    </ul>
  );
}
