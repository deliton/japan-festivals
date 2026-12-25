import Link from "next/link";
import type { Lang } from "@/lib/dates";
import { eventPath } from "@/lib/site";
import { eventName } from "@/lib/text";
import { Distance } from "../event/distance";
import { StateBadge } from "../event/state-badge";
import type { CardEvent } from "../event/types";
import { TypeIcon } from "../event/type-icon";
import { shortWhen, soonText } from "../event/when";
import { BigDate, dateParts } from "../landing/big-date";
import type { Origin } from "../places/store";
import styles from "./upcoming.module.css";

interface Props {
  event: CardEvent;
  lang: Lang;
  today: string;
  origins: readonly Origin[];
}

export function DateRow({ event, lang, today, origins }: Props) {
  const origin = origins[event.near_index ?? 0];
  const km = event.distance_km;
  const name = eventName(event, lang);
  const original = eventName(event, "ja");
  const soon = soonText(event, lang, today);
  return (
    <li>
      <Link href={eventPath(event, lang)} prefetch={false}>
        <BigDate parts={dateParts(event, lang)} />
        <span className={styles.name}>
          <strong>
            <TypeIcon type={event.type} size={18} /> {name}
          </strong>
          {name !== original && <span lang="ja">{original}</span>}
          <span>
            {lang === "ja" ? event.city_ja : event.city_en}
            {origin && typeof km === "number" && <Distance km={km} slot={origin.slot} name={origin.name} lang={lang} />}
          </span>
        </span>
        <span className={styles.when}>
          {shortWhen(event, lang, today)}
          {soon && <b>{soon}</b>}
        </span>
        <StateBadge state={event.state} lang={lang} />
      </Link>
    </li>
  );
}
