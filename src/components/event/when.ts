import { addDays, daysBetween, type Lang, monthText, rangeText } from "@/lib/dates";
import type { Dated, EventSummary } from "@/lib/types";
import { type Days, weekendsAt } from "../soon/days";

const MONTHS_WITHOUT_YEAR = 300;

export function withoutYear(text: string, lang: Lang): string {
  return lang === "ja" ? text.replace(/^\d{4}年/, "") : text.replace(/, \d{4}$/, "");
}

export function shortWhen(event: Dated, lang: Lang, today: string): string {
  const { start_date: start, end_date: end, month, year, state } = event;
  if (!start || !end) {
    if (!month) return lang === "ja" ? "日程不明" : "Date unknown";
    return monthText(year, month, lang);
  }
  const full = rangeText(start, end, lang);
  const near = start.slice(0, 4) === end.slice(0, 4) && end >= today && start < addDays(today, MONTHS_WITHOUT_YEAR);
  const text = near ? withoutYear(full, lang) : full;
  if (state !== "uncertain") return text;
  return lang === "ja" ? `${text}ごろ` : `Around ${text}`;
}

export const hasBegun = ({ start_date, end_date }: Dated, today: string): boolean =>
  start_date !== null && end_date !== null && start_date < today && today <= end_date;

export function nextWhen(event: Dated, lang: Lang, today: string): string {
  if (!hasBegun(event, today)) return shortWhen(event, lang, today);
  const until = withoutYear(rangeText(event.end_date ?? "", event.end_date ?? "", lang), lang);
  const unsure = event.state === "uncertain";
  if (lang === "ja") return `${until}${unsure ? "ごろ" : ""}まで`;
  return `Until ${unsure ? "around " : ""}${until}`;
}

export const thisWeekend = (today: string): Days => weekendsAt(today).now;

interface SoonWords {
  now: string;
  usual: string;
  weekend: string;
  tomorrow: string;
  days: (count: number) => string;
}

const SOON: Record<Lang, SoonWords> = {
  ja: {
    now: "開催中",
    usual: "例年なら今日",
    weekend: "今週末",
    tomorrow: "明日",
    days: (count) => `${count}日後`,
  },
  en: {
    now: "On now",
    usual: "Usually today",
    weekend: "This weekend",
    tomorrow: "Tomorrow",
    days: (count) => `In ${count} days`,
  },
};

export type Counted = Pick<EventSummary, "start_date" | "end_date" | "state">;

export const hasCountdown = ({ start_date, end_date, state }: Counted): boolean =>
  Boolean(start_date && end_date) && (state === "confirmed" || state === "expected");

export function soonText(event: Counted, lang: Lang, today: string): string | null {
  const { start_date: start, end_date: end, state } = event;
  if (!start || !end || end < today || !hasCountdown(event)) return null;
  const words = SOON[lang];
  const days = daysBetween(today, start);
  if (days <= 0) return state === "confirmed" ? words.now : words.usual;
  const weekend = thisWeekend(today);
  if (start <= weekend.to && end >= weekend.from) return words.weekend;
  return days === 1 ? words.tomorrow : words.days(days);
}
