import type { SourceRow } from "@/app/_data/sources";
import { type Lang, rangeText } from "@/lib/dates";
import { countText } from "../home/area-list";
import { SOURCES, TERMS } from "./copy";
import styles from "./sources.module.css";

function Terms({ terms, lang }: { terms: string; lang: Lang }) {
  const known = TERMS[terms];
  if (known) {
    return (
      <a href={known.url} rel="license noopener">
        {known.name}
      </a>
    );
  }
  if (terms === "reserved") return SOURCES[lang].reserved;
  return terms === "unstated" ? SOURCES[lang].noTerms : terms;
}

export function SourceList({ sources, lang }: { sources: readonly SourceRow[]; lang: Lang }) {
  const words = SOURCES[lang];
  const colon = lang === "ja" ? "：" : ": ";
  return (
    <ul className={styles.sources}>
      {sources.map((source) => (
        <li key={source.id}>
          <b>{lang === "ja" ? source.name_ja : source.name_en}</b>
          {source.site && (
            <a href={source.site} rel="noopener">
              {source.site}
            </a>
          )}
          <span>
            {words.used}
            {colon}
            {words.festivalsUsed} ({countText(source.events, lang)})
          </span>
          {source.attribution && (
            <span>
              {words.credited}
              {colon}
              <span lang="ja">{source.attribution}</span>
            </span>
          )}
          <span className={styles.muted}>
            {words.terms}
            {colon}
            <Terms terms={source.terms} lang={lang} />
            {lang === "ja" ? "・" : " · "}
            {words.checked}
            {colon}
            {rangeText(source.checked_on, source.checked_on, lang)}
          </span>
        </li>
      ))}
    </ul>
  );
}

export function ReferenceList({ lang }: { lang: Lang }) {
  const words = SOURCES[lang];
  const colon = lang === "ja" ? "：" : ": ";
  return (
    <ul className={styles.sources}>
      {words.references.map((reference) => (
        <li key={reference.url}>
          <b>{reference.name}</b>
          <a href={reference.url} rel="noopener">
            {reference.url}
          </a>
          <span>
            {words.used}
            {colon}
            {reference.used}
          </span>
          <span className={styles.muted}>
            {words.terms}
            {colon}
            <a href={reference.terms_url} rel="license noopener">
              {reference.terms}
            </a>
          </span>
        </li>
      ))}
    </ul>
  );
}
