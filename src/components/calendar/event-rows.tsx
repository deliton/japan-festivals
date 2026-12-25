import Link from "next/link";
import type { Lang } from "@/lib/dates";
import { eventName, placeText, TYPE_LABEL } from "@/lib/text";
import { eventPath } from "@/lib/site";
import { kmText } from "../event/distance";
import { PhotoCredit, Picture } from "../event/event-card";
import { PlatinumMark } from "../event/platinum";
import { StateBadge } from "../event/state-badge";
import { TypeIcon } from "../event/type-icon";
import type { CardEvent } from "../event/types";
import { Icon } from "../ui/icon";
import ui from "../ui/ui.module.css";
import { CALENDAR } from "./copy";
import styles from "./event-rows.module.css";

const PLATINUM: Record<Lang, string> = { ja: "プラチナ", en: "Platinum" };

function Where({ event, lang }: { event: CardEvent; lang: Lang }) {
  if (typeof event.distance_km !== "number") return <span>{placeText(event, lang)}</span>;
  return (
    <span className={styles.distance}>
      <Icon name="place" size={14} />
      <span className={ui.visuallyHidden}>{CALENDAR[lang].fromPlaces}</span>
      {kmText(event.distance_km, lang)}
    </span>
  );
}

function Row({ event, lang }: { event: CardEvent; lang: Lang }) {
  const name = eventName(event, lang);
  return (
    <Link href={eventPath(event, lang)} prefetch={false} className={styles.row}>
      <Picture event={event} lang={lang} />
      <span className={styles.text}>
        <span className={styles.name}>
          <TypeIcon type={event.type} size={16} />
          <span>
            <span className={ui.visuallyHidden}>{TYPE_LABEL[event.type][lang]} </span>
            <strong lang={lang === "en" && name === event.name_ja ? "ja" : undefined}>{name}</strong>
          </span>
        </span>
        <span className={styles.facts}>
          <StateBadge state={event.state} lang={lang} />
          <Where event={event} lang={lang} />
        </span>
        <PhotoCredit event={event} />
      </span>
      {event.is_platinum === 1 && (
        <span>
          <PlatinumMark />
          <span className={ui.visuallyHidden}>{PLATINUM[lang]}</span>
        </span>
      )}
    </Link>
  );
}

interface Props {
  lang: Lang;
  events: readonly CardEvent[];
  rest: number;
  moreHref: string;
}

export function EventRows({ lang, events, rest, moreHref }: Props) {
  return (
    <>
      <ul className={styles.rows}>
        {events.map((event) => (
          <li key={event.occurrence_id}>
            <Row event={event} lang={lang} />
          </li>
        ))}
      </ul>
      {rest > 0 && (
        <Link href={moreHref} prefetch={false} className={styles.more}>
          {CALENDAR[lang].more(rest)}
        </Link>
      )}
    </>
  );
}
