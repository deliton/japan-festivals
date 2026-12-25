import { type Lang, MONTHS_EN } from "@/lib/dates";
import type { EventSummary } from "@/lib/types";

const short = (day: string) => `${Number(day.slice(5, 7))}.${Number(day.slice(8, 10))}`;

type Dated = Pick<EventSummary, "start_date" | "end_date" | "month" | "state">;

export function bigDate({ start_date: start, end_date: end, month, state }: Dated, lang: Lang): string {
  if (!start || !end) {
    if (!month) return "?";
    return lang === "ja" ? `${month}月` : (MONTHS_EN[month - 1] ?? "").slice(0, 3);
  }
  const text = start === end ? short(start) : `${short(start)} – ${short(end)}`;
  if (state !== "uncertain") return text;
  return lang === "ja" ? `${text}ごろ` : `around ${text}`;
}
