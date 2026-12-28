import { thumb } from "./thumb";
import Link from "next/link";
import type { Lang } from "@/lib/dates";
import { eventName, placeText, TYPE_LABEL } from "@/lib/text";
import { eventPath } from "@/lib/site";
import { GOLD, type Tier } from "@/lib/types";
import { Medal, RankBadge } from "../rank/medal";
import { metalClass } from "../rank/metals";
import rank from "../rank/rank.module.css";
import { Cover } from "./cover";
import { Distance } from "./distance";
import styles from "./event-card.module.css";
import { Reason } from "./reason";
import { StateBadge } from "./state-badge";
import { TypeIcon } from "./type-icon";
import type { CardEvent } from "./types";
import { hasCountdown, shortWhen } from "./when";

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
    place: "会場",
    visitor: "みんなの写真",
    organiser: "主催者提供",
    famous: "全国的に有名",
  },
  en: {
    illustration: "Illustration",
    place: "Venue",
    visitor: "Visitor photo",
    organiser: "Organiser",
    famous: "Famous nationwide",
  },
} as const;

type Pictured = Pick<CardEvent, "id" | "motif" | "type" | "tier"> &
  Partial<Pick<CardEvent, "image_url" | "image_kind" | "image_focus_x" | "image_focus_y">>;

function Photo({ event: { image_url, image_focus_x: x, image_focus_y: y } }: { event: Pictured }) {
  if (!image_url) return null;
  const focus = typeof x === "number" && typeof y === "number" ? `${x * 100}% ${y * 100}%` : undefined;
  return <img src={thumb(image_url, 330)} alt="" loading="lazy" decoding="async" style={{ objectPosition: focus }} />;
}

const SIZE: Record<Tier, string | undefined> = {
  0: styles.picture,
  1: styles.picture,
  2: styles.pictureSilver,
  3: styles.pictureGold,
};

const frameOf = (tier: Tier): string =>
  [SIZE[tier], tier > 0 && rank.frame, metalClass(rank, tier)].filter(Boolean).join(" ");

export function Picture({ event, lang }: { event: Pictured; lang: Lang }) {
  const kind = event.image_url ? (event.image_kind ?? "illustration") : "illustration";
  return (
    <div className={frameOf(event.tier)}>
      <div className={styles.art}>
        {event.image_url ? <Photo event={event} /> : <Cover event={event} />}
        {kind !== "event" && <span className={styles.label}>{WORDS[lang][kind]}</span>}
      </div>
      {event.tier !== 0 && (
        <span className={rank.mark}>
          <Medal rank={event.tier} size={24} />
        </span>
      )}
    </div>
  );
}

export function PhotoCredit({ event }: { event: Pick<Partial<CardEvent>, "image_credit"> }) {
  return event.image_credit ? (
    <small lang="ja" className={styles.credit}>
      {event.image_credit}
    </small>
  ) : null;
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

function CardReason({ event, lang }: { event: CardEvent; lang: Lang }) {
  const famous = event.tier === GOLD || event.scale === "national" ? WORDS[lang].famous : null;
  if (!famous && !hasCountdown(event)) return null;
  const { start_date, end_date, state } = event;
  return <Reason event={{ start_date, end_date, state }} famous={famous} lang={lang} />;
}

export function EventCard({ event, lang, today, origins = [], withReason = false }: Props) {
  const origin = typeof event.near_index === "number" ? origins[event.near_index] : undefined;
  return (
    <Link href={eventPath(event, lang)} className={styles.card} prefetch={false}>
      <div className={styles.body}>
        <Picture event={event} lang={lang} />
        <div className={styles.text}>
          <RankBadge tier={event.tier} lang={lang} />
          <Name event={event} lang={lang} />
          <span className={styles.when}>{shortWhen(event, lang, today)}</span>
          <StateBadge state={event.state} lang={lang} />
          <div className={styles.where}>
            <span>{placeText(event, lang)}</span>
            {origin && typeof event.distance_km === "number" && (
              <Distance km={event.distance_km} slot={origin.slot} name={origin.name} lang={lang} />
            )}
          </div>
          <PhotoCredit event={event} />
        </div>
      </div>
      {withReason && <CardReason event={event} lang={lang} />}
    </Link>
  );
}
