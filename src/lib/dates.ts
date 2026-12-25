import { must } from "./must";

export type Lang = "ja" | "en";
export const LANGS: readonly Lang[] = ["ja", "en"];

export const isLang = (value: string): value is Lang => value === "ja" || value === "en";

const DAY = 86_400_000;

export function todayInJapan(now: Date = new Date()): string {
  return new Date(now.getTime() + 9 * 3_600_000).toISOString().slice(0, 10);
}

export function isDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const time = Date.parse(`${value}T00:00:00Z`);
  return Number.isFinite(time) && new Date(time).toISOString().startsWith(value);
}

export function addDays(day: string, count: number): string {
  return new Date(Date.parse(`${day}T00:00:00Z`) + count * DAY).toISOString().slice(0, 10);
}

export function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / DAY);
}

const WEEKDAYS = {
  ja: ["日", "月", "火", "水", "木", "金", "土"],
  en: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
};
export const MONTHS_EN = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

function dayText(day: string, lang: Lang, withYear: boolean): string {
  const [year, month, date] = day.split("-").map(Number) as [number, number, number];
  const weekday = WEEKDAYS[lang][new Date(`${day}T00:00:00Z`).getUTCDay()];
  if (lang === "ja") return `${withYear ? `${year}年` : ""}${month}月${date}日(${weekday})`;
  return `${weekday}, ${must(MONTHS_EN[month - 1], "month").slice(0, 3)} ${date}${withYear ? `, ${year}` : ""}`;
}

export function rangeText(start: string, end: string, lang: Lang): string {
  if (start === end) return dayText(start, lang, true);
  const sameYear = start.slice(0, 4) === end.slice(0, 4);
  if (lang === "ja") return `${dayText(start, lang, true)}〜${dayText(end, lang, !sameYear)}`;
  return `${dayText(start, lang, !sameYear)} – ${dayText(end, lang, true)}`;
}

export function monthText(year: number, month: number, lang: Lang): string {
  return lang === "ja" ? `${year}年${month}月` : `${MONTHS_EN[month - 1]} ${year}`;
}
