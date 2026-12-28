"use client";

import type { Lang } from "@/lib/dates";
import { isOver } from "@/lib/edition";
import type { Occurrence } from "@/lib/types";
import { StateBadge } from "../event/state-badge";
import { useTodaySince } from "../event/today";
import { soonText } from "../event/when";
import { EVENT_PAGE } from "./copy";
import { plainDays } from "./dates";
import styles from "./days-list.module.css";

const hasBegun = ({ start_date }: Occurrence, today: string): boolean => start_date !== null && start_date <= today;

function markOf(day: Occurrence, isNext: boolean, lang: Lang, today: string): string | null {
  const words = EVENT_PAGE[lang];
  if (isOver(day, today)) return words.passed;
  if (!isNext) return null;
  return (hasBegun(day, today) && soonText(day, lang, today)) || words.nextDay;
}

export function DaysList({ days, lang, built }: { days: readonly Occurrence[]; lang: Lang; built: string }) {
  const today = useTodaySince(built);
  const texts = plainDays(days, lang);
  const next = days.findIndex((day) => day.state !== "cancelled" && !isOver(day, today));
  return (
    <section className={styles.days} aria-labelledby="all-days">
      <h2 id="all-days">{EVENT_PAGE[lang].allDays}</h2>
      <ol>
        {days.map((day, index) => {
          const mark = markOf(day, index === next, lang, today);
          const When = day.state === "cancelled" ? "s" : "span";
          return (
            <li key={texts[index]} className={isOver(day, today) ? styles.over : undefined}>
              <When className={styles.when}>{texts[index]}</When>
              <span className={styles.marks}>
                {mark && <strong className={index === next ? styles.next : undefined}>{mark}</strong>}
                <StateBadge state={day.state} lang={lang} />
              </span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
