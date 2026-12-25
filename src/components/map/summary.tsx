import Link from "next/link";
import type { Lang } from "@/lib/dates";
import { TYPE_LABEL } from "@/lib/text";
import { pathOfSlug } from "@/lib/site";
import { Distance } from "../event/distance";
import { PhotoCredit, Picture } from "../event/event-card";
import { PlatinumBadge } from "../event/platinum";
import { StateBadge } from "../event/state-badge";
import { TypeIcon } from "../event/type-icon";
import ui from "../ui/ui.module.css";
import { MAP } from "./copy";
import { isApproximate, isPlaced, type MapEvent } from "./points";
import styles from "./summary.module.css";
import type { Nearest } from "./view";

interface Props {
  event: MapEvent;
  lang: Lang;
  nearest: Nearest | null;
  withPlace?: boolean | undefined;
}

export function Summary({ event, lang, nearest, withPlace = false }: Props) {
  return (
    <Link href={pathOfSlug(event.slug, lang)} className={styles.summary} prefetch={false}>
      <div className={styles.picture}>
        <Picture event={event} lang={lang} />
      </div>
      <div className={styles.text}>
        {event.is_platinum === 1 && <PlatinumBadge lang={lang} />}
        <div className={styles.name}>
          <TypeIcon type={event.type} size={15} />
          <span>
            <span className={ui.visuallyHidden}>{TYPE_LABEL[event.type][lang]}</span>
            <strong>{event.name}</strong>
            {event.original && <span lang="ja">{event.original}</span>}
          </span>
        </div>
        <span className={styles.when}>{event.when}</span>
        <span className={styles.facts}>
          <StateBadge state={event.state} lang={lang} />
          {nearest && <Distance km={nearest.km} slot={nearest.slot} name={nearest.name} lang={lang} />}
        </span>
        {withPlace && (
          <span className={styles.place}>
            {event.place}
            {isPlaced(event) && isApproximate(event) && <b>{MAP[lang].approximate}</b>}
          </span>
        )}
        <PhotoCredit event={event} />
      </div>
    </Link>
  );
}
