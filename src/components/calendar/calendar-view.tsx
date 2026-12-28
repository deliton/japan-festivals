import type { Lang } from "@/lib/dates";
import type { RankName } from "@/lib/types";
import { RankLinks } from "../rank/rank-links";
import { Icon } from "../ui/icon";
import styles from "./calendar.module.css";
import { CALENDAR, fullMonth, monthName } from "./copy";
import { type Addresses, DayPanel, StepLink } from "./day-panel";
import { EventRows } from "./event-rows";
import { Legend, type LegendScope } from "./legend";
import { calendarHref, listHref, type Query, tierQuery } from "./links";
import { daysOf, MonthGrid } from "./month-grid";
import { MonthHeading } from "./month-heading";
import { Pending } from "./pending";
import { ScopeNote, ScopeSwitch } from "./scope-switch";
import type { CalendarMonth } from "./types";
import { YearBar } from "./year-bar";

interface Props {
  lang: Lang;
  calendar: CalendarMonth;
  scope: LegendScope;
  query: Query;
  tier: RankName | undefined;
  onMonthPage: boolean;
}

function addressesOf({ lang, calendar: { month }, query, scope, tier, onMonthPage }: Props): Addresses {
  return {
    day: (day) => calendarHref(lang, onMonthPage || !day.startsWith(month) ? day.slice(0, 7) : null, query, day),
    month: (item) => calendarHref(lang, item, query),
    list: (from, to, state) =>
      listHref(lang, query, [
        ["from", from],
        ["to", to],
        ...(from === to ? [["undated", "0"] as const] : []),
        ...(state ? [["state", state] as const] : []),
      ]),
    everywhere: scope.kind === "near" ? calendarHref(lang, month, tierQuery(tier)) : null,
  };
}

function Controls({
  lang,
  calendar,
  scope,
  query,
  tier,
  addresses,
}: Omit<Props, "onMonthPage"> & { addresses: Addresses }) {
  const words = CALENDAR[lang];
  const { month, previous, next } = calendar;
  return (
    <div className={styles.controls}>
      <ScopeSwitch
        lang={lang}
        path={calendarHref(lang, month, [])}
        tier={tier}
        nearHref={scope.kind === "near" ? calendarHref(lang, month, query) : null}
        inArea={scope.kind === "area"}
      />
      <div className={styles.steps}>
        <StepLink
          href={previous && addresses.month(previous)}
          label={previous ? words.previousMonth(fullMonth(previous, lang)) : ""}
          icon="previous"
          kind="month"
        />
        <StepLink
          href={next && addresses.month(next)}
          label={next ? words.nextMonth(fullMonth(next, lang)) : ""}
          icon="next"
          kind="month"
        />
        <Legend lang={lang} scope={scope} />
      </div>
    </div>
  );
}

function Undated({ lang, calendar, addresses }: { lang: Lang; calendar: CalendarMonth; addresses: Addresses }) {
  const { month, undated } = calendar;
  if (undated.total === 0) return null;
  const every = daysOf(month);
  return (
    <details className={styles.undated}>
      <summary>
        <Icon name="month_only" size={20} />
        <span>{CALENDAR[lang].undated(monthName(month, lang), undated.total)}</span>
        <Icon name="down" size={18} />
      </summary>
      <EventRows
        lang={lang}
        events={undated.events}
        rest={undated.rest}
        moreHref={addresses.list(`${month}-01`, every.at(-1) ?? month, "month_only")}
      />
    </details>
  );
}

export function CalendarView(props: Props) {
  const { lang, calendar, scope, query, tier } = props;
  const place = query.filter(([name]) => name !== "tier");
  const { month, days, chosen, year } = calendar;
  const addresses = addressesOf(props);
  return (
    <div className={styles.layout}>
      <div className={styles.wall}>
        <MonthHeading lang={lang} month={month} area={scope.kind === "area" ? scope.name : null} />
        <Controls lang={lang} calendar={calendar} scope={scope} query={query} tier={tier} addresses={addresses} />
        <RankLinks
          lang={lang}
          current={tier}
          hrefOf={(name) => calendarHref(lang, month, [...place, ...tierQuery(name)])}
          pending={<Pending kind="month" />}
        />
        {scope.kind === "all" && <ScopeNote lang={lang} />}
        <YearBar lang={lang} entries={year} current={month} hrefOf={addresses.month} />
        <div className={styles.lanterns} key={query.join()}>
          <MonthGrid lang={lang} month={month} days={days} hrefOf={addresses.day} selected={chosen?.date} linkEmpty />
          <p className={styles.loading}>{CALENDAR[lang].loading}</p>
        </div>
        <Undated lang={lang} calendar={calendar} addresses={addresses} />
      </div>
      <DayPanel lang={lang} calendar={calendar} scope={scope} addresses={addresses} />
    </div>
  );
}
