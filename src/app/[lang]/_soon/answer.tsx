import { Fragment } from "react";
import styles from "@/components/areas/areas.module.css";
import {
  countSentence,
  mainSentences,
  monthsText,
  nearestSentences,
  type Sentence,
  SOON_PAGE,
  statesText,
} from "@/components/soon/copy";
import type { Lang } from "@/lib/dates";
import type { Soon } from "../../_data/soon";
import type { Place } from "./places";

export const NAMED = 3;

export const answerOf = ({ name }: Place, { now, total, cards, nearest }: Soon, lang: Lang) => ({
  count: countSentence(name, now, total, lang),
  named: [...mainSentences(cards.slice(0, NAMED), lang), ...nearestSentences(nearest, lang)],
});

function Named({ sentences, lang }: { sentences: readonly Sentence[]; lang: Lang }) {
  return sentences.map(({ id, before, name, isJapanese, after }) => (
    <Fragment key={id}>
      {before}
      <span lang={isJapanese ? "ja" : undefined}>{name}</span>
      {after}
      {lang === "en" && " "}
    </Fragment>
  ));
}

export function Answer({ place, soon, lang }: { place: Place; soon: Soon; lang: Lang }) {
  const { count, named } = answerOf(place, soon, lang);
  const { undated, now, states } = soon;
  return (
    <>
      <p className={styles.lead}>{count}</p>
      {named.length > 0 && (
        <p className={styles.lead}>
          <Named sentences={named} lang={lang} />
        </p>
      )}
      <p className={styles.lead}>
        {statesText(states, lang)} {undated > 0 && SOON_PAGE[lang].undated(undated, monthsText(now, lang))}{" "}
        {place.coverage}
      </p>
    </>
  );
}
