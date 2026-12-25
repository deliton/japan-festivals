import Link from "next/link";
import { Fragment } from "react";
import type { Lang } from "@/lib/dates";
import { eventName } from "@/lib/text";
import type { EventSummary } from "@/lib/types";
import { eventPath } from "@/lib/site";
import { AdSlot } from "../ad-slot";
import { PlatinumMark } from "../event/platinum";
import { StateBadge } from "../event/state-badge";
import { countText } from "../home/area-list";
import styles from "./areas.module.css";
import { AREAS } from "./copy";
import { MoreLink } from "./more-link";
import { monthName, rowWhen, type YearPlan } from "./year";

const ROWS = 7;
const AD_AFTER = 6;

function townOf(event: EventSummary, lang: Lang, withWard: boolean): string {
  if (lang === "en") return [event.town_en, withWard ? event.city_en.split(", ")[0] : null].filter(Boolean).join(", ");
  return `${withWard ? event.city_ja.replace(/^.+?市(?=.+区$)/, "") : ""}${event.address_ja ?? ""}`;
}

interface RowProps {
  event: EventSummary;
  lang: Lang;
  withWard: boolean;
}

function EventRow({ event, lang, withWard }: RowProps) {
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
          {event.is_platinum === 1 && <PlatinumMark />}
          {name}
        </strong>
        <span className={styles.town}>{townOf(event, lang, withWard)}</span>
      </Link>
    </li>
  );
}

function EventRows({ events, lang, withWard }: { events: readonly EventSummary[]; lang: Lang; withWard: boolean }) {
  return (
    <ul>
      {events.map((event) => (
        <EventRow key={event.occurrence_id} event={event} lang={lang} withWard={withWard} />
      ))}
    </ul>
  );
}

interface Props {
  plan: YearPlan;
  lang: Lang;
  withWard: boolean;
  hrefOf: (month: number) => string;
}

function Month({ plan, lang, withWard, hrefOf, month }: Props & { month: number }) {
  const words = AREAS[lang];
  const events = plan.months[month - 1] ?? [];
  const name = monthName(month, lang);
  const rest = events.length - ROWS;
  return (
    <div className={styles.monthList}>
      <h3 id={`m${month}`}>
        {name}
        <small>{countText(events.length, lang)}</small>
      </h3>
      {events.length === 0 && <p className={styles.nothing}>{words.noneInMonth}</p>}
      {events.length > 0 && <EventRows events={events.slice(0, ROWS)} lang={lang} withWard={withWard} />}
      {rest > 0 && <MoreLink href={hrefOf(month)} label={words.restOfMonth(name, rest)} />}
    </div>
  );
}

export function MonthList(props: Props) {
  const { plan, lang, withWard } = props;
  return (
    <>
      {plan.months.map((_, index) => (
        <Fragment key={monthName(index + 1, lang)}>
          <Month {...props} month={index + 1} />
          {index + 1 === AD_AFTER && <AdSlot lang={lang} slot="list" shape="banner" />}
        </Fragment>
      ))}
      {plan.unknown.length > 0 && (
        <div className={styles.monthList}>
          <h3>
            {AREAS[lang].unknownMonth}
            <small>{countText(plan.unknown.length, lang)}</small>
          </h3>
          <EventRows events={plan.unknown} lang={lang} withWard={withWard} />
        </div>
      )}
    </>
  );
}
