import Link from "next/link";
import { Fragment } from "react";
import type { Fold, Folds } from "@/app/_data/list";
import type { Lang } from "@/lib/dates";
import { GOLD } from "@/lib/types";
import { AdSlot, hasAd } from "../ad-slot";
import { EventCard, type OriginPlace } from "../event/event-card";
import grid from "../event/event-grid.module.css";
import type { CardEvent } from "../event/types";
import { shortWhen } from "../event/when";
import { Icon } from "../ui/icon";
import { hrefOf, type ListAddress, PAGE_SIZE } from "./address";
import styles from "./cards.module.css";
import { LIST } from "./copy";

const AD_AFTER = 6;

export interface CardsProps {
  lang: Lang;
  address: ListAddress;
  today: string;
  events: readonly CardEvent[];
  folds: Folds;
  origins?: readonly OriginPlace[] | undefined;
}

export const anchorOf = (index: number): string => `more-${index}`;

function FoldRow({ lang, address, today, fold }: Pick<CardsProps, "lang" | "address" | "today"> & { fold: Fold }) {
  const { date, total } = fold;
  const day = { start_date: date, end_date: date, month: null, year: 0, state: "expected" } as const;
  return (
    <li className={styles.row}>
      <Link
        href={hrefOf(lang, { ...address, from: date, to: date, undated: undefined, offset: 0, page: 1 })}
        className={styles.fold}
        prefetch={false}
      >
        {LIST[lang].folded(shortWhen(day, lang, today), total)}
        <Icon name="next" size={20} />
      </Link>
    </li>
  );
}

export function Cards({ lang, address, today, events, folds, origins }: CardsProps) {
  return (
    <ul className={`${grid.grid} ${styles.cards}`}>
      {events.map((event, index) => {
        const fold = folds[event.occurrence_id];
        const isStart = index > 0 && index % PAGE_SIZE === 0;
        return (
          <Fragment key={event.occurrence_id}>
            <li id={isStart ? anchorOf(index) : undefined} className={event.tier === GOLD ? grid.wide : undefined}>
              <EventCard event={event} lang={lang} today={today} origins={origins} withReason />
            </li>
            {fold && <FoldRow lang={lang} address={address} today={today} fold={fold} />}
            {index === AD_AFTER - 1 && hasAd("list") && (
              <li className={styles.row}>
                <AdSlot lang={lang} slot="list" shape="banner" />
              </li>
            )}
          </Fragment>
        );
      })}
    </ul>
  );
}
