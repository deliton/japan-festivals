import { type Lang, MONTHS_EN, rangeText } from "@/lib/dates";
import { whenText } from "@/lib/text";
import type { EventSummary } from "@/lib/types";

type Dated = Pick<EventSummary, "start_date" | "end_date" | "month" | "year" | "state">;

export function lastDay({ start_date, end_date, month, year }: Dated): string | null {
  if (start_date && end_date) return end_date;
  return month === null ? null : `${year}-${String(month).padStart(2, "0")}-31`;
}

export function isOver(event: Dated, today: string): boolean {
  const last = lastDay(event);
  return last !== null && last < today;
}

function dropYear(text: string, lang: Lang): string {
  const years = text.match(/\d{4}/g) ?? [];
  if (years.length !== 1) return text;
  return lang === "ja" ? text.replace(/\d{4}年/, "") : text.replace(/,? \d{4}$/, "");
}

const shorten = (text: string, lang: Lang): string => dropYear(text, lang).replace(/^(\d+)月(.+〜)\1月/, "$1月$2");

export const plainRange = (start: string, end: string, lang: Lang): string =>
  shorten(rangeText(start, end, lang), lang);

export const plainWhen = (event: EventSummary, lang: Lang): string => shorten(whenText(event, lang), lang);

export function calendarDay(day: string, lang: Lang): string {
  return new Intl.DateTimeFormat(lang === "ja" ? "ja-JP" : "en-US", {
    dateStyle: lang === "ja" ? "long" : "medium",
    timeZone: "UTC",
  }).format(new Date(`${day}T00:00:00Z`));
}

export interface PosterPart {
  big: string;
  small: string;
}

function dayPart(day: string, lang: Lang): PosterPart {
  const [, month, date] = day.split("-").map(Number);
  const weekday = new Intl.DateTimeFormat(lang, { weekday: "short", timeZone: "UTC" }).format(
    new Date(`${day}T00:00:00Z`),
  );
  return { big: `${month}.${date}`, small: lang === "ja" ? `(${weekday})` : weekday };
}

function monthPart(month: number, lang: Lang): PosterPart {
  return lang === "ja"
    ? { big: String(month), small: "月" }
    : { big: (MONTHS_EN[month - 1] ?? "").slice(0, 3), small: "" };
}

export function posterParts({ start_date, end_date, month }: Dated, lang: Lang): PosterPart[] {
  if (!start_date || !end_date) return month ? [monthPart(month, lang)] : [];
  const first = dayPart(start_date, lang);
  if (start_date === end_date) return [first];
  const last = dayPart(end_date, lang);
  return [first, { ...last, big: `– ${last.big}` }];
}

export function posterYear({ start_date, end_date, year }: Dated, lang: Lang): string {
  const first = start_date?.slice(0, 4) ?? String(year);
  const last = end_date?.slice(0, 4) ?? first;
  const text = first === last ? first : `${first}–${last}`;
  return lang === "ja" ? `${text}年` : text;
}
