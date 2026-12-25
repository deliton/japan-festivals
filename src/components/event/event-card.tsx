import Link from "next/link";
import type { Lang } from "@/lib/dates";
import { eventName, placeText, TYPE_LABEL } from "@/lib/text";
import { Cover } from "./cover";
import { Distance } from "./distance";
import styles from "./event-card.module.css";
import { PlatinumBadge } from "./platinum";
import { StateBadge } from "./state-badge";
import { TypeIcon } from "./type-icon";
import type { CardEvent } from "./types";
import { shortWhen, soonText } from "./when";

export interface OriginPlace {
  slot: number;
  name: string;
}

interface Props {
  event: CardEvent;
  lang: Lang;
  today: string;
  origins?: readonly OriginPlace[] | undefined;
  withReason?: boolean | undefined;
}

const WORDS = {
  ja: {
    illustration: "イラスト",
    place: "会場の写真",
    visitor: "みんなの写真",
    organiser: "主催者提供",
    famous: "全国的に有名",
  },
  en: {
    illustration: "Illustration",
    place: "The place",
    visitor: "Visitor photo",
    organiser: "Organiser",
    famous: "Famous nationwide",
  },
} as const;

type Pictured = Pick<CardEvent, "id" | "motif" | "type" | "is_platinum" | "image_url" | "image_kind">;

export function Picture({ event, lang }: { event: Pictured; lang: Lang }) {
  const kind = event.image_url ? (event.image_kind ?? "illustration") : "illustration";
  return (
    <div className={event.is_platinum ? styles.pictureLarge : styles.picture}>
      {event.image_url ? <img src={event.image_url} alt="" loading="lazy" decoding="async" /> : <Cover event={event} />}
      {kind !== "event" && <span className={styles.label}>{WORDS[lang][kind]}</span>}
    </div>
  );
}

function Name({ event, lang }: { event: CardEvent; lang: Lang }) {
  const name = eventName(event, lang);
  const original = eventName(event, "ja");
  return (
    <div className={styles.name}>
      <TypeIcon type={event.type} />
      <div>
        <span className={styles.hidden}>{TYPE_LABEL[event.type][lang]}</span>
        <strong>{name}</strong>
        {name !== original && <span lang="ja">{original}</span>}
      </div>
    </div>
  );
}

function reason(event: CardEvent, lang: Lang, today: string): string {
  const parts = [
    event.is_platinum || event.scale === "national" ? WORDS[lang].famous : null,
    soonText(event, lang, today),
  ];
  return parts.filter(Boolean).join(lang === "ja" ? "・" : " · ");
}

export function EventCard({ event, lang, today, origins = [], withReason = false }: Props) {
  const origin = event.near_index === undefined ? undefined : origins[event.near_index];
  return (
    <Link href={`/${lang}/events/${event.id}`} className={styles.card} prefetch={false}>
      <div className={styles.body}>
        <Picture event={event} lang={lang} />
        <div className={styles.text}>
          {event.is_platinum === 1 && <PlatinumBadge lang={lang} />}
          <Name event={event} lang={lang} />
          <span className={styles.when}>{shortWhen(event, lang, today)}</span>
          <StateBadge state={event.state} lang={lang} />
          <div className={styles.where}>
            <span>{placeText(event, lang)}</span>
            {origin && event.distance_km !== undefined && (
              <Distance km={event.distance_km} slot={origin.slot} name={origin.name} lang={lang} />
            )}
          </div>
        </div>
      </div>
      {withReason && <div className={styles.reason}>{reason(event, lang, today)}</div>}
    </Link>
  );
}
