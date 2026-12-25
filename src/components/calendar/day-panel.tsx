import Link from "next/link";
import type { ReactNode } from "react";
import type { Lang } from "@/lib/dates";
import { AdSlot } from "../ad-slot";
import { countText } from "../home/area-list";
import { Icon, type IconName } from "../ui/icon";
import styles from "./calendar.module.css";
import { CALENDAR, dayTitle, monthName } from "./copy";
import { EventRows } from "./event-rows";
import rows from "./event-rows.module.css";
import type { LegendScope } from "./legend";
import { Pending } from "./pending";
import type { CalendarMonth, ChosenDay, DayCount } from "./types";

const EVENTS_FOR_AD = 5;

export interface Addresses {
  day: (day: string) => string;
  month: (month: string) => string;
  list: (from: string, to: string, state?: string) => string;
  everywhere: string | null;
}

export function StepLink({
  href,
  label,
  icon,
  kind,
}: {
  href: string | null;
  label: string;
  icon: IconName;
  kind: "day" | "month";
}) {
  if (!href) return <span className={styles.stepOff} />;
  return (
    <Link href={href} scroll={false} prefetch={false} className={styles.step} aria-label={label}>
      <Icon name={icon} />
      <Pending kind={kind} />
    </Link>
  );
}

function OpenNext({
  lang,
  upcoming,
  hrefOf,
  children,
}: {
  lang: Lang;
  upcoming: DayCount | null;
  hrefOf: Addresses["day"];
  children: ReactNode;
}) {
  const words = CALENDAR[lang];
  const day = upcoming && dayTitle(upcoming.date, lang);
  return (
    <>
      <p className={styles.nothing}>
        {children} {upcoming && day && words.nextIs(day, countText(upcoming.total, lang))}
      </p>
      {upcoming && day && (
        <Link href={hrefOf(upcoming.date)} scroll={false} prefetch={false} className={rows.more}>
          {words.open(day)}
          <Pending kind="day" />
        </Link>
      )}
    </>
  );
}

interface PanelProps {
  lang: Lang;
  calendar: CalendarMonth;
  scope: LegendScope;
  addresses: Addresses;
}

function DayEvents({ lang, calendar, chosen, scope, addresses }: PanelProps & { chosen: ChosenDay }) {
  const words = CALENDAR[lang];
  const [only] = calendar.total === 1 && scope.kind !== "near" ? chosen.events : [];
  return (
    <>
      {chosen.total === 0 && (
        <OpenNext lang={lang} upcoming={calendar.upcoming} hrefOf={addresses.day}>
          {words.noneThatDay}
        </OpenNext>
      )}
      {chosen.total === 1 && only && (
        <p>
          {words.onlyOne(monthName(calendar.month, lang), scope.kind === "area" ? scope.name : null)}{" "}
          {only.state === "uncertain" && words.notConfirmed}
        </p>
      )}
      {chosen.events.length > 0 && (
        <EventRows
          lang={lang}
          events={chosen.events}
          rest={chosen.rest}
          moreHref={addresses.list(chosen.date, chosen.date)}
        />
      )}
      {chosen.total >= EVENTS_FOR_AD && <AdSlot lang={lang} slot="list" shape="box" />}
    </>
  );
}

function DayHead({ lang, chosen, addresses }: { lang: Lang; chosen: ChosenDay; addresses: Addresses }) {
  const words = CALENDAR[lang];
  const { date, previous, next, total, cancelled } = chosen;
  const counts = [countText(total, lang), cancelled > 0 && words.cancelled(cancelled)].filter(Boolean);
  return (
    <div className={styles.dayHead}>
      <StepLink href={previous && addresses.day(previous)} label={words.previousDay} icon="previous" kind="day" />
      <h2 aria-live="polite">
        {dayTitle(date, lang)}
        <span>{counts.join(lang === "ja" ? "・" : ", ")}</span>
      </h2>
      <StepLink href={next && addresses.day(next)} label={words.nextDay} icon="next" kind="day" />
    </div>
  );
}

function NoDay({ lang, calendar, addresses }: { lang: Lang; calendar: CalendarMonth; addresses: Addresses }) {
  const words = CALENDAR[lang];
  if (calendar.empty && addresses.everywhere) {
    return (
      <>
        <p className={styles.nothing}>{words.noneNear}</p>
        <Link href={addresses.everywhere} scroll={false} prefetch={false} className={rows.more}>
          {words.showAll}
          <Pending kind="month" />
        </Link>
      </>
    );
  }
  return (
    <OpenNext lang={lang} upcoming={calendar.upcoming} hrefOf={addresses.day}>
      {calendar.undated.total > 0 ? words.noDate : words.noDay}
    </OpenNext>
  );
}

export function DayPanel(props: PanelProps) {
  const { lang, calendar, addresses } = props;
  const { chosen } = calendar;
  return (
    <section className={styles.day} aria-label={chosen ? dayTitle(chosen.date, lang) : monthName(calendar.month, lang)}>
      {chosen ? (
        <>
          <DayHead lang={lang} chosen={chosen} addresses={addresses} />
          <div className={styles.dayEvents}>
            <DayEvents {...props} chosen={chosen} />
          </div>
        </>
      ) : (
        <NoDay lang={lang} calendar={calendar} addresses={addresses} />
      )}
    </section>
  );
}
