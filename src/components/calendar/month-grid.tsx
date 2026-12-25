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

const SPOKEN = {
  ja: {
    comma: "、",
    date: (month: number, day: number) => `${month}月${day}日`,
    total: (count: number) => `${count}件`,
    platinum: (count: number) => `プラチナ${count}件`,
    fireworks: "花火あり",
    confirmed: "日程確定あり",
    uncertain: "すべて日程未確認",
    holiday: "祝日",
  },
  en: {
    comma: ", ",
    date: (month: number, day: number) => `${MONTHS_EN[month - 1]} ${day}`,
    total: (count: number) => (count === 1 ? "1 event" : `${count} events`),
    platinum: (count: number) => `${count} Platinum`,
    fireworks: "fireworks",
    confirmed: "some dates confirmed",
    uncertain: "every date marked not confirmed",
    holiday: "public holiday",
  },
};

function spoken(count: DayCount, holiday: boolean, lang: Lang): string {
  const words = SPOKEN[lang];
  return [
    words.date(Number(count.date.slice(5, 7)), Number(count.date.slice(8))),
    words.total(count.total),
    count.platinum > 0 && words.platinum(count.platinum),
    count.fireworks > 0 && words.fireworks,
    count.confirmed > 0 && words.confirmed,
    count.total > 0 && count.uncertain === count.total && words.uncertain,
    holiday && words.holiday,
  ]
    .filter(Boolean)
    .join(words.comma);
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

interface DayProps {
  lang: Lang;
  count: DayCount;
  holiday: boolean;
  href: string | null;
  selected: boolean;
}

function Day({ lang, count, holiday, href, selected }: DayProps) {
  const label = spoken(count, holiday, lang);
  const cell = <Cell count={count} holiday={holiday} lang={lang} />;
  if (href === null) {
    return (
      <span role="img" aria-label={label}>
        {cell}
      </span>
    );
  }
  return (
    <Link href={href} scroll={false} prefetch={false} aria-label={label} aria-current={selected ? "date" : undefined}>
      {cell}
      <Pending kind="day" />
    </Link>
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
          const place = {
            "--order": index,
            gridColumnStart: index === 0 ? weekday(day) + 1 : undefined,
          } as CSSProperties;
          return (
            <li key={day} style={place}>
              <Day
                lang={lang}
                count={count}
                holiday={free.has(day)}
                href={linkEmpty || count.total > 0 ? hrefOf(day) : null}
                selected={day === selected}
              />
            </li>
          );
        })}
      </ol>
    </div>
  );
}
