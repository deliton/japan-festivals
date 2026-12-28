import type { Lang } from "@/lib/dates";
import { editionDays } from "@/lib/edition";
import { BASIS_TEXT, whenText } from "@/lib/text";
import { StateBadge } from "../event/state-badge";
import { EVENT_PAGE, STABILITY_TEXT } from "./copy";
import { calendarDay, plainDays } from "./dates";
import { type Fact, FactsList } from "./facts-list";
import { alternativeText, usualDays } from "./facts";
import styles from "./page.module.css";
import { pastRows } from "./past";
import { Sheet } from "./sheet";
import { SourceList } from "./sources";
import type { EventDetail } from "@/lib/types";

export const BASIS_ID = "date-basis";

export function reasons(detail: EventDetail, lang: Lang): Fact[] {
  const { event } = detail;
  const days = editionDays(detail);
  const words = EVENT_PAGE[lang];
  const usual = usualDays(detail, lang);
  const alternative = alternativeText(detail, lang);
  const isFromRule = usual && event.state !== "confirmed";
  const stability = STABILITY_TEXT[event.stability]?.[lang];
  return [
    ...(usual ? [{ key: "rule", label: words.rule, value: usual }] : []),
    {
      key: "date",
      label: isFromRule ? words.applied(event.year) : words.announced,
      value: days.length > 1 ? plainDays(days, lang).join(words.listed) : whenText(event, lang),
    },
    ...(alternative ? [{ key: "alternative", label: words.alternative, value: alternative }] : []),
    {
      key: "evidence",
      label: words.evidence,
      value: BASIS_TEXT[event.basis]?.[lang] ?? event.basis,
      notes: stability ? [stability] : [],
    },
  ];
}

function lastChecked({ event, occurrences }: EventDetail, lang: Lang): Fact[] {
  const edition = occurrences.find((item) => item.year === event.year && item.start_date === event.start_date);
  if (!edition) return [];
  return [{ key: "checked", label: EVENT_PAGE[lang].lastChecked, value: calendarDay(edition.checked_on, lang) }];
}

export function DateBasis({ detail, lang }: { detail: EventDetail; lang: Lang }) {
  const words = EVENT_PAGE[lang];
  const past = pastRows(detail, lang);
  return (
    <Sheet id={BASIS_ID} title={words.basis} lang={lang}>
      <div>
        <StateBadge state={detail.event.state} lang={lang} />
      </div>
      <FactsList facts={reasons(detail, lang)} stacked />
      {past.length > 0 && (
        <section className={styles.part}>
          <h3>{words.past}</h3>
          <FactsList facts={past.map(({ year, label, text }) => ({ key: `${year}${text}`, label, value: text }))} />
        </section>
      )}
      <section className={styles.part}>
        <h3>{words.sources}</h3>
        <SourceList sources={detail.sources} lang={lang} />
        <FactsList facts={lastChecked(detail, lang)} />
      </section>
    </Sheet>
  );
}
