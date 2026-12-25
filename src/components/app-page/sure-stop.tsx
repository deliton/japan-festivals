import Link from "next/link";
import type { Lang } from "@/lib/dates";
import { BASIS_TEXT, eventName, warningText } from "@/lib/text";
import type { EventSummary, Rule } from "@/lib/types";
import { eventPath } from "@/lib/site";
import { StateBadge } from "../event/state-badge";
import styles from "./app-page.module.css";
import { bigDate } from "./big-date";
import { APP } from "./copy";
import { Stop } from "./stop";

export interface StateExample {
  event: EventSummary;
  rule: Rule | null;
}

function DateSlip({ event, rule, lang }: StateExample & { lang: Lang }) {
  const basis = BASIS_TEXT[event.basis]?.[lang];
  return (
    <li className={styles.slip}>
      <span className={styles.date}>{bigDate(event, lang)}</span>
      <StateBadge state={event.state} lang={lang} />
      <Link href={eventPath(event, lang)} prefetch={false}>
        {eventName(event, lang)}
      </Link>
      <p>{warningText(event, rule, lang) ?? (basis && `${APP[lang].sure.basis}${basis}`)}</p>
    </li>
  );
}

export function SureStop({ lang, examples }: { lang: Lang; examples: readonly StateExample[] }) {
  const visual = (
    <ul className={styles.slips}>
      {examples.map((example) => (
        <DateSlip key={example.event.occurrence_id} {...example} lang={lang} />
      ))}
    </ul>
  );
  return <Stop words={APP[lang].sure} side="below" visual={visual} />;
}
