import type { Lang } from "@/lib/dates";
import { eventName, TYPE_LABEL } from "@/lib/text";
import { PlatinumBadge } from "../event/platinum";
import { TypeIcon } from "../event/type-icon";
import { Icon } from "../ui/icon";
import ui from "../ui/ui.module.css";
import { EVENT_PAGE } from "./copy";
import { DatePanel } from "./date-panel";
import { directionsUrl, factRows, isExact } from "./facts";
import { FactsList } from "./facts-list";
import styles from "./page.module.css";
import { PLATINUM_ID } from "./platinum-note";
import type { PageDetail, PageEvent } from "./types";

function Reading({ event, lang }: { event: PageEvent; lang: Lang }) {
  if (event.reading) {
    return (
      <p className={ui.muted} lang="ja">
        {event.reading}
      </p>
    );
  }
  if (event.place_reading || !/\p{Script=Han}/u.test(event.name_ja)) return null;
  return <p className={ui.muted}>{EVENT_PAGE[lang].unread}</p>;
}

function Name({ event, lang }: { event: PageEvent; lang: Lang }) {
  const name = eventName(event, lang);
  const other = eventName(event, lang === "ja" ? "en" : "ja");
  return (
    <div>
      <Reading event={event} lang={lang} />
      <h1 lang={name === event.name_ja ? "ja" : undefined}>{name}</h1>
      {other !== name && (
        <p className={styles.other} lang={lang === "ja" ? "en" : "ja"}>
          {other}
        </p>
      )}
    </div>
  );
}

function Directions({ event, lang }: { event: PageEvent; lang: Lang }) {
  const words = EVENT_PAGE[lang];
  const url = event.state === "cancelled" ? null : directionsUrl(event);
  if (!url) return null;
  const exact = isExact(event);
  return (
    <a href={url} rel="noopener" className={styles.directions}>
      <Icon name={exact ? "directions" : "map"} size={20} />
      {exact ? words.directions : words.search}
      <span className={ui.visuallyHidden}>{words.opensMaps}</span>
    </a>
  );
}

export function Summary({ detail, lang, today }: { detail: PageDetail; lang: Lang; today: string }) {
  const { event } = detail;
  return (
    <div className={styles.summary}>
      <div className={styles.kind}>
        <TypeIcon type={event.type} size={20} />
        <strong className={styles[event.type]}>{TYPE_LABEL[event.type][lang]}</strong>
        {event.is_platinum === 1 && (
          <button type="button" popoverTarget={PLATINUM_ID} className={styles.platinum}>
            <PlatinumBadge lang={lang} />
            <span className={ui.visuallyHidden}>{EVENT_PAGE[lang].platinum}</span>
          </button>
        )}
      </div>
      <Name event={event} lang={lang} />
      <DatePanel detail={detail} lang={lang} today={today} />
      <FactsList facts={factRows(detail, lang)} />
      <Directions event={event} lang={lang} />
    </div>
  );
}
