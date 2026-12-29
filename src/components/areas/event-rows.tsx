import Link from "next/link";
import type { Lang } from "@/lib/dates";
import { eventPath } from "@/lib/site";
import { eventName, streetText } from "@/lib/text";
import type { EventSummary } from "@/lib/types";
import { StateBadge } from "../event/state-badge";
import { RankMark } from "../rank/medal";
import styles from "./areas.module.css";
import { rowWhen } from "./year";

type PlaceOf = (event: EventSummary, lang: Lang) => string;

export const townWith =
  (withWard: boolean): PlaceOf =>
  (event, lang) => {
    if (lang === "en")
      return [streetText(event, lang), withWard ? event.city_en.split(", ")[0] : null].filter(Boolean).join(", ");
    return `${withWard ? event.city_ja.replace(/^.+?市(?=.+区$)/, "") : ""}${streetText(event, lang)}`;
  };

export const yearAndTown: PlaceOf = (event, lang) => {
  const year = lang === "ja" ? `${event.year}年` : String(event.year);
  return [year, streetText(event, lang)].filter(Boolean).join(lang === "ja" ? "・" : ", ");
};

interface Props {
  events: readonly EventSummary[];
  lang: Lang;
  placeOf: PlaceOf;
}

function EventRow({ event, lang, placeOf }: Omit<Props, "events"> & { event: EventSummary }) {
  const name = eventName(event, lang);
  const inJapanese = lang === "en" && name === event.name_ja;
  return (
    <li>
      <Link href={eventPath(event, lang)} className={styles.event} prefetch={false}>
        <span className={styles.when}>
          <b>{rowWhen(event, lang)}</b>
          <span>
            <StateBadge state={event.state} lang={lang} />
          </span>
        </span>
        <strong lang={inJapanese ? "ja" : undefined}>
          <RankMark tier={event.tier} lang={lang} />
          {name}
        </strong>
        <span className={styles.town}>{placeOf(event, lang)}</span>
      </Link>
    </li>
  );
}

export function EventRows({ events, lang, placeOf }: Props) {
  return (
    <ul>
      {events.map((event) => (
        <EventRow key={event.occurrence_id} event={event} lang={lang} placeOf={placeOf} />
      ))}
    </ul>
  );
}
