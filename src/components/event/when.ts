import { addDays, daysBetween, type Lang, monthText, rangeText } from "@/lib/dates";
import type { EventSummary } from "@/lib/types";

const MONTHS_WITHOUT_YEAR = 300;

type Dated = Pick<EventSummary, "start_date" | "end_date" | "month" | "year" | "state">;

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
  const near = start.slice(0, 4) === end.slice(0, 4) && start < addDays(today, MONTHS_WITHOUT_YEAR);
  const text = near ? withoutYear(full, lang) : full;
  if (state !== "uncertain") return text;
  return lang === "ja" ? `${text}ごろ` : `Around ${text}`;
}

function weekendOf(today: string): { from: string; to: string } {
  const weekday = new Date(`${today}T00:00:00Z`).getUTCDay();
  const saturday = weekday === 0 ? addDays(today, -1) : addDays(today, 6 - weekday);
  return { from: saturday, to: addDays(saturday, 1) };
}

export function thisWeekend(today: string): { from: string; to: string } {
  const weekend = weekendOf(today);
  return { from: weekend.from < today ? today : weekend.from, to: weekend.to };
}

interface SoonWords {
  now: string;
  weekend: string;
  tomorrow: string;
  days: (count: number) => string;
}

const SOON: Record<Lang, SoonWords> = {
  ja: { now: "開催中", weekend: "今週末", tomorrow: "明日", days: (count) => `${count}日後` },
  en: { now: "On now", weekend: "This weekend", tomorrow: "Tomorrow", days: (count) => `In ${count} days` },
};

export function soonText({ start_date: start, end_date: end }: Dated, lang: Lang, today: string): string | null {
  if (!start || !end || end < today) return null;
  const words = SOON[lang];
  const days = daysBetween(today, start);
  if (days <= 0) return words.now;
  const weekend = thisWeekend(today);
  if (start <= weekend.to && end >= weekend.from) return words.weekend;
  return days === 1 ? words.tomorrow : words.days(days);
}
