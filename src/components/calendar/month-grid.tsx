import Link from "next/link";
import type { CSSProperties } from "react";
import { addDays, type Lang, MONTHS_EN } from "@/lib/dates";
import { PlatinumMark } from "../event/platinum";
import { TypeIcon } from "../event/type-icon";
import { holidays } from "./holidays";
import { Lantern } from "./lantern";
import styles from "./month-grid.module.css";
import { Pending } from "./pending";
import type { DayCount } from "./types";

const HEADS: Record<Lang, readonly string[]> = {
  ja: ["日", "月", "火", "水", "木", "金", "土"],
  en: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
};

const HOLIDAY: Record<Lang, string> = { ja: "祝", en: "H" };

const weekday = (day: string) => new Date(`${day}T00:00:00Z`).getUTCDay();

export function daysOf(month: string): string[] {
  const first = `${month}-01`;
  return Array.from({ length: 31 }, (_, index) => addDays(first, index)).filter((day) => day.startsWith(month));
}

const none = (date: string): DayCount => ({ date, total: 0, fireworks: 0, confirmed: 0, uncertain: 0, platinum: 0 });

function spoken(count: DayCount, holiday: boolean, lang: Lang): string {
  const [, month, day] = count.date.split("-").map(Number) as [number, number, number];
  if (lang === "ja") {
    return [
      `${month}月${day}日`,
      `${count.total}件`,
      count.platinum > 0 && `プラチナ${count.platinum}件`,
      count.fireworks > 0 && "花火あり",
      count.confirmed > 0 && "日程確定あり",
      count.total > 0 && count.uncertain === count.total && "すべて日程未確認",
      holiday && "祝日",
    ]
      .filter(Boolean)
      .join("、");
  }
  return [
    `${MONTHS_EN[month - 1]} ${day}`,
    count.total === 1 ? "1 event" : `${count.total} events`,
    count.platinum > 0 && `${count.platinum} Platinum`,
    count.fireworks > 0 && "fireworks",
    count.confirmed > 0 && "some dates confirmed",
    count.total > 0 && count.uncertain === count.total && "no date confirmed",
    holiday && "public holiday",
  ]
    .filter(Boolean)
    .join(", ");
}

function Cell({ count, holiday, lang }: { count: DayCount; holiday: boolean; lang: Lang }) {
  const rest = holiday || weekday(count.date) === 0;
  return (
    <>
      {holiday && <span className={styles.holiday}>{HOLIDAY[lang]}</span>}
      {count.platinum > 0 && (
        <span className={styles.platinum}>
          <PlatinumMark size={16} />
        </span>
      )}
      <span className={styles.fireworks}>{count.fireworks > 0 && <TypeIcon type="fireworks" size={13} />}</span>
      <span className={rest ? styles.restDay : styles.day}>{Number(count.date.slice(8))}</span>
      <span className={count.confirmed > 0 ? styles.confirmed : styles.dot} />
      <Lantern total={count.total} uncertain={count.uncertain} />
    </>
  );
}

interface Props {
  lang: Lang;
  month: string;
  days: ReadonlyMap<string, DayCount>;
  hrefOf: (day: string) => string;
  selected?: string | null | undefined;
  linkEmpty?: boolean | undefined;
}

export function MonthGrid({ lang, month, days, hrefOf, selected, linkEmpty = false }: Props) {
  const every = daysOf(month);
  const free = holidays(Number(month.slice(0, 4)));
  return (
    <div className={styles.panel}>
      <div className={styles.heads} aria-hidden="true">
        {HEADS[lang].map((head) => (
          <span key={head}>{head}</span>
        ))}
      </div>
      <ol className={styles.grid}>
        {every.map((day, index) => {
          const count = days.get(day) ?? none(day);
          const holiday = free.has(day);
          const label = spoken(count, holiday, lang);
          const cell = <Cell count={count} holiday={holiday} lang={lang} />;
          const place = {
            "--order": index,
            gridColumnStart: index === 0 ? weekday(day) + 1 : undefined,
          } as CSSProperties;
          return (
            <li key={day} style={place}>
              {linkEmpty || count.total > 0 ? (
                <Link
                  href={hrefOf(day)}
                  scroll={false}
                  prefetch={false}
                  aria-label={label}
                  aria-current={day === selected ? "date" : undefined}
                >
                  {cell}
                  <Pending kind="day" />
                </Link>
              ) : (
                <span role="img" aria-label={label}>
                  {cell}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
