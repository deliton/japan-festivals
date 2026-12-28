import type { ReactNode } from "react";
import type { Lang } from "@/lib/dates";
import { GOLD } from "@/lib/types";
import { EventCard, type OriginPlace } from "./event-card";
import styles from "./event-grid.module.css";
import type { CardEvent } from "./types";

interface Props {
  events: readonly CardEvent[];
  lang: Lang;
  today: string;
  origins?: readonly OriginPlace[] | undefined;
  withReason?: boolean | undefined;
  after?: ReactNode | undefined;
}

export function EventGrid({ events, lang, today, origins, withReason, after }: Props) {
  return (
    <ul className={styles.grid}>
      {events.map((event) => (
        <li key={event.occurrence_id} className={event.tier === GOLD ? styles.wide : undefined}>
          <EventCard event={event} lang={lang} today={today} origins={origins} withReason={withReason} />
        </li>
      ))}
      {after}
    </ul>
  );
}
