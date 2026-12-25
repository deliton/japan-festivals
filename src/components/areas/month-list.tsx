import { Fragment } from "react";
import type { Lang } from "@/lib/dates";
import { AdSlot } from "../ad-slot";
import { countText } from "../home/area-list";
import styles from "./areas.module.css";
import { AREAS } from "./copy";
import { EventRows, townWith } from "./event-rows";
import { MoreLink } from "./more-link";
import { monthName, type YearPlan } from "./year";

const ROWS = 7;
const AD_AFTER = 6;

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
  const shown = withWard ? events.slice(0, ROWS) : events;
  const rest = events.length - shown.length;
  return (
    <div className={styles.monthList}>
      <h3 id={`m${month}`}>
        {name}
        <small>{countText(events.length, lang)}</small>
      </h3>
      {events.length === 0 && <p className={styles.nothing}>{words.noneInMonth}</p>}
      {events.length > 0 && <EventRows events={shown} lang={lang} placeOf={townWith(withWard)} />}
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
          <EventRows events={plan.unknown} lang={lang} placeOf={townWith(withWard)} />
        </div>
      )}
    </>
  );
}
